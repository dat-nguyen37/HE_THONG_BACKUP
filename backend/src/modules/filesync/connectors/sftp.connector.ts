import { Client, ConnectConfig, SFTPWrapper, Stats } from "ssh2";
import { Readable } from "stream";
import { pipeline, finished } from "stream/promises";
import encryptionService from "../../connection/services/encryption.service";

export interface SftpFileInfo {
  name: string;
  path: string;
  size: number;
  modifiedAt: Date;
  isDirectory: boolean;
}

export interface SftpConfig {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
  passphrase?: string;
  basePath?: string;
}

/** Thời gian chờ tối đa cho các lệnh metadata SFTP (stat, mkdir, rename, unlink...) */
const SFTP_OP_TIMEOUT_MS = 45_000;
/** Thời gian chờ tối đa cho readdir (thư mục phẳng hàng trăm nghìn file trên Windows có thể mất nhiều phút) */
const SFTP_LIST_TIMEOUT_MS = 1_200_000;
/** Thời gian chờ tối đa sau khi ghi xong stream để server đóng handle file */
const SFTP_UPLOAD_CLOSE_TIMEOUT_MS = 30_000;

/** Chuẩn hoá đường dẫn SFTP sang dấu "/" (kể cả đường dẫn Windows có "\") */
function toPosixPath(p: string): string {
  return p.trim().replace(/\\/g, "/").replace(/\/+/g, "/");
}

function withSftpTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
  onTimeout?: () => void,
): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      try {
        onTimeout?.();
      } catch {
        // ignore cleanup error
      }
      reject(new Error(`${label} (quá ${Math.round(ms / 1000)}s không phản hồi)`));
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * SFTP Connector
 * Handle SFTP connections and file operations
 */
class SftpConnector {
  private client: Client | null = null;
  private sftp: SFTPWrapper | null = null;
  private config: SftpConfig;

  constructor(config: SftpConfig) {
    this.config = config;
  }

  /**
   * Connect to SFTP server
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const client = new Client();
      this.client = client;
      let settled = false;

      const connectConfig: ConnectConfig = {
        host: this.config.host,
        port: this.config.port,
        username: this.config.username,
        readyTimeout: 30_000,
        // Phát hiện sớm kết nối TCP/SSH chết ngầm (tránh treo vô thời hạn khi chạy nhiều giờ)
        keepaliveInterval: 15_000,
        keepaliveCountMax: 3,
      };

      if (this.config.password) {
        connectConfig.password = this.config.password;
      }

      if (this.config.privateKey) {
        connectConfig.privateKey = this.config.privateKey;
        if (this.config.passphrase) {
          connectConfig.passphrase = this.config.passphrase;
        }
      }

      client.on("ready", () => {
        client.sftp((err, sftp) => {
          if (err) {
            if (!settled) {
              settled = true;
              reject(err);
            }
            return;
          }
          this.sftp = sftp;
          sftp.on("close", () => {
            if (this.sftp === sftp) this.sftp = null;
          });
          sftp.on("error", () => {
            if (this.sftp === sftp) this.sftp = null;
          });
          if (!settled) {
            settled = true;
            resolve();
          }
        });
      });

      client.on("error", (err) => {
        if (this.client === client) {
          this.sftp = null;
        }
        if (!settled) {
          settled = true;
          reject(err);
        }
      });

      client.on("close", () => {
        if (this.client === client) {
          this.sftp = null;
          this.client = null;
        }
        if (!settled) {
          settled = true;
          reject(new Error("SFTP connection closed during handshake"));
        }
      });

      client.connect(connectConfig);
    });
  }

  /**
   * Disconnect from SFTP server
   */
  async disconnect(): Promise<void> {
    const sftp = this.sftp;
    const client = this.client;
    this.sftp = null;
    this.client = null;
    if (sftp) {
      try {
        sftp.end();
      } catch {
        // ignore
      }
    }
    if (client) {
      try {
        client.end();
      } catch {
        // ignore
      }
    }
  }

  /**
   * List files in directory
   */
  async listFiles(remotePath: string): Promise<SftpFileInfo[]> {
    if (!this.sftp) throw new Error("Not connected");
    const sftpPath = toPosixPath(remotePath);
    const sftp = this.sftp;

    return withSftpTimeout(
      new Promise((resolve, reject) => {
        const onClose = () => reject(new Error(`SFTP connection closed while reading ${sftpPath}`));
        sftp.once("close", onClose);
        sftp.readdir(sftpPath, (err, list) => {
          sftp.removeListener("close", onClose);
          if (err) {
            reject(err);
            return;
          }

          const files: SftpFileInfo[] = list.map((item) => ({
            name: item.filename,
            path: `${sftpPath}/${item.filename}`.replace(/\/+/g, "/"),
            size: item.attrs.size,
            modifiedAt: new Date(item.attrs.mtime * 1000),
            isDirectory: (item.attrs.mode & 0o40000) !== 0,
          }));

          resolve(files);
        });
      }),
      SFTP_LIST_TIMEOUT_MS,
      `SFTP readdir ${sftpPath}`,
    );
  }

  /**
   * Download file from remote
   */
  async downloadFile(remotePath: string, startAt = 0): Promise<Readable> {
    if (!this.sftp) throw new Error("Not connected");
    const sftpPath = toPosixPath(remotePath);

    const readStream = this.sftp.createReadStream(sftpPath, startAt > 0 ? { start: startAt } : undefined);
    return readStream;
  }

  /**
   * Upload file to remote
   */
  async uploadFile(
    remotePath: string,
    data: Buffer | Readable,
    _knownSize?: number,
    appendAt = 0,
  ): Promise<void> {
    if (!this.sftp) throw new Error("Not connected");

    // Convert Windows path to SFTP path (forward slashes)
    const sftpPath = toPosixPath(remotePath);
    console.log("📤 [SFTP] Uploading to:", sftpPath);

    // appendAt > 0: ghi tiếp vào file đang dở từ byte appendAt (nối tiếp khi đứt mạng)
    const writeStream = this.sftp.createWriteStream(
      sftpPath,
      appendAt > 0 ? { flags: "r+", start: appendAt } : undefined,
    );
    const source = Buffer.isBuffer(data) ? Readable.from([data]) : data;
    // Đăng ký trước khi ghi: chờ handle file thật sự đóng ('close' đến sau 'finish').
    // Rename/xoá .part khi handle còn mở → trên Windows OpenSSH bị khoá file, để lại file tạm.
    const sftp = this.sftp;
    const closed = new Promise<void>((resolve, reject) => {
      const onClose = () => {
        sftp.removeListener("close", onSftpClose);
        resolve();
      };
      const onError = (err: Error) => {
        sftp.removeListener("close", onSftpClose);
        reject(err);
      };
      const onSftpClose = () => {
        writeStream.removeListener("close", onClose);
        writeStream.removeListener("error", onError);
        reject(new Error(`SFTP connection closed while finishing upload: ${sftpPath}`));
      };
      writeStream.once("close", onClose);
      writeStream.once("error", onError);
      sftp.once("close", onSftpClose);
    });
    // pipeline: lỗi ở nguồn hoặc đích đều làm promise reject (pipe() không truyền lỗi)
    await pipeline(source, writeStream);
    await withSftpTimeout(
      closed,
      SFTP_UPLOAD_CLOSE_TIMEOUT_MS,
      `SFTP upload close ${sftpPath}`,
      () => writeStream.destroy(),
    );
  }

  /**
   * Mở stream đọc file + promise báo khi đọc xong (dùng chung interface với FTP/S3)
   */
  async openReadStream(remotePath: string, startAt = 0): Promise<{ stream: Readable; done: Promise<void> }> {
    const stream = await this.downloadFile(remotePath, startAt);
    return { stream, done: finished(stream) };
  }

  /**
   * Đổi tên, ghi đè đích nếu đã tồn tại.
   * Ưu tiên posix-rename của OpenSSH (đổi tên nguyên tử); server khác → xoá đích rồi rename.
   */
  async rename(fromPath: string, toPath: string): Promise<void> {
    if (!this.sftp) throw new Error("Not connected");
    const from = fromPath.replace(/\\/g, "/");
    const to = toPath.replace(/\\/g, "/");
    const sftp = this.sftp;

    try {
      await withSftpTimeout(
        new Promise<void>((resolve, reject) =>
          sftp.ext_openssh_rename(from, to, (err) => (err ? reject(err) : resolve())),
        ),
        SFTP_OP_TIMEOUT_MS,
        `SFTP posix-rename ${to}`,
      );
      return;
    } catch {
      // Server không hỗ trợ extension hoặc timeout → kiểm tra lại & fallback
    }

    if (await this.exists(to)) {
      await this.deleteFile(to);
    }
    await withSftpTimeout(
      new Promise<void>((resolve, reject) =>
        sftp.rename(from, to, (err) => (err ? reject(err) : resolve())),
      ),
      SFTP_OP_TIMEOUT_MS,
      `SFTP rename ${to}`,
    );
  }

  /**
   * Kích thước file (null nếu không tồn tại)
   */
  async getSize(remotePath: string): Promise<number | null> {
    try {
      const st = await this.stat(remotePath);
      return st.size;
    } catch {
      return null;
    }
  }

  /**
   * Delete file on remote
   */
  async deleteFile(remotePath: string): Promise<void> {
    if (!this.sftp) throw new Error("Not connected");
    const sftpPath = toPosixPath(remotePath);
    const sftp = this.sftp;

    return withSftpTimeout(
      new Promise((resolve, reject) => {
        sftp.unlink(sftpPath, (err) => {
          if (err) reject(err);
          else resolve();
        });
      }),
      SFTP_OP_TIMEOUT_MS,
      `SFTP delete ${sftpPath}`,
    );
  }

  /**
   * Create directory on remote
   */
  async mkdir(remotePath: string): Promise<void> {
    if (!this.sftp) throw new Error("Not connected");

    // Convert Windows path to SFTP path (forward slashes)
    const sftpPath = remotePath.replace(/\\/g, "/");
    const sftp = this.sftp;
    console.log("📁 [SFTP] mkdir:", sftpPath);

    return withSftpTimeout(
      new Promise((resolve, reject) => {
        sftp.mkdir(sftpPath, (err) => {
          if (err) {
            console.log("❌ [SFTP] mkdir error:", err.message);
            reject(err);
          } else {
            console.log("✅ [SFTP] mkdir success:", sftpPath);
            resolve();
          }
        });
      }),
      SFTP_OP_TIMEOUT_MS,
      `SFTP mkdir ${sftpPath}`,
    );
  }

  /**
   * Check if file exists
   */
  async exists(remotePath: string): Promise<boolean> {
    if (!this.sftp) throw new Error("Not connected");

    // Convert Windows path to SFTP path (forward slashes)
    const sftpPath = remotePath.replace(/\\/g, "/");
    const sftp = this.sftp;
    console.log("🔍 [SFTP] Checking exists:", sftpPath);

    return withSftpTimeout(
      new Promise<boolean>((resolve) => {
        sftp.stat(sftpPath, (err) => {
          console.log("🔍 [SFTP] exists result:", !err);
          resolve(!err);
        });
      }),
      SFTP_OP_TIMEOUT_MS,
      `SFTP exists ${sftpPath}`,
    );
  }

  /**
   * Get file stats
   */
  async stat(remotePath: string): Promise<Stats> {
    if (!this.sftp) throw new Error("Not connected");
    const sftpPath = toPosixPath(remotePath);
    const sftp = this.sftp;

    return withSftpTimeout(
      new Promise((resolve, reject) => {
        sftp.stat(sftpPath, (err, stats) => {
          if (err) reject(err);
          else resolve(stats!);
        });
      }),
      SFTP_OP_TIMEOUT_MS,
      `SFTP stat ${sftpPath}`,
    );
  }

  /**
   * Get available disk space
   */
  async getDiskSpace(remotePath?: string): Promise<{
    total: number;
    available: number;
    used: number;
  }> {
    if (!this.sftp) throw new Error("Not connected");
    const target = toPosixPath(remotePath || this.config.basePath || "/");
    const sftp = this.sftp;
    // statvfs@openssh.com — có trên OpenSSH (Linux, Windows OpenSSH); server khác báo lỗi → người gọi bỏ qua bước kiểm tra
    return withSftpTimeout(
      new Promise((resolve, reject) => {
        try {
          sftp.ext_openssh_statvfs(target, (err, fs) => {
            if (err) return reject(err);
            const unit = Number(fs.f_frsize) || Number(fs.f_bsize) || 0;
            const total = Number(fs.f_blocks) * unit;
            const available = Number(fs.f_bavail) * unit;
            resolve({ total, available, used: Math.max(0, total - Number(fs.f_bfree) * unit) });
          });
        } catch (err) {
          reject(err);
        }
      }),
      SFTP_OP_TIMEOUT_MS,
      `SFTP statvfs ${target}`,
    );
  }
}

export default SftpConnector;
