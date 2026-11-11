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

/** Chuẩn hoá đường dẫn SFTP sang dấu "/" (kể cả đường dẫn Windows có "\") */
function toPosixPath(p: string): string {
  return p.trim().replace(/\\/g, "/").replace(/\/+/g, "/");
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
      this.client = new Client();

      const connectConfig: ConnectConfig = {
        host: this.config.host,
        port: this.config.port,
        username: this.config.username,
        readyTimeout: 30_000,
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

      this.client.on("ready", () => {
        this.client!.sftp((err, sftp) => {
          if (err) {
            reject(err);
            return;
          }
          this.sftp = sftp;
          resolve();
        });
      });

      this.client.on("error", (err) => {
        reject(err);
      });

      this.client.connect(connectConfig);
    });
  }

  /**
   * Disconnect from SFTP server
   */
  async disconnect(): Promise<void> {
    if (this.sftp) {
      this.sftp.end();
      this.sftp = null;
    }
    if (this.client) {
      this.client.end();
      this.client = null;
    }
  }

  /**
   * List files in directory
   */
  async listFiles(remotePath: string): Promise<SftpFileInfo[]> {
    if (!this.sftp) throw new Error("Not connected");
    const sftpPath = toPosixPath(remotePath);

    return new Promise((resolve, reject) => {
      this.sftp!.readdir(sftpPath, (err, list) => {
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
    });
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
    const closed = new Promise<void>((resolve) => {
      writeStream.once("close", () => resolve());
    });
    // pipeline: lỗi ở nguồn hoặc đích đều làm promise reject (pipe() không truyền lỗi)
    await pipeline(source, writeStream);
    await closed;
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
      await new Promise<void>((resolve, reject) =>
        sftp.ext_openssh_rename(from, to, (err) => (err ? reject(err) : resolve())),
      );
      return;
    } catch {
      // Server không hỗ trợ extension → fallback
    }

    if (await this.exists(to)) {
      await this.deleteFile(to);
    }
    await new Promise<void>((resolve, reject) =>
      sftp.rename(from, to, (err) => (err ? reject(err) : resolve())),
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

    return new Promise((resolve, reject) => {
      this.sftp!.unlink(sftpPath, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  /**
   * Create directory on remote
   */
  async mkdir(remotePath: string): Promise<void> {
    if (!this.sftp) throw new Error("Not connected");

    // Convert Windows path to SFTP path (forward slashes)
    const sftpPath = remotePath.replace(/\\/g, "/");
    console.log("📁 [SFTP] mkdir:", sftpPath);

    return new Promise((resolve, reject) => {
      this.sftp!.mkdir(sftpPath, (err) => {
        if (err) {
          console.log("❌ [SFTP] mkdir error:", err.message);
          reject(err);
        } else {
          console.log("✅ [SFTP] mkdir success:", sftpPath);
          resolve();
        }
      });
    });
  }

  /**
   * Check if file exists
   */
  async exists(remotePath: string): Promise<boolean> {
    if (!this.sftp) throw new Error("Not connected");

    // Convert Windows path to SFTP path (forward slashes)
    const sftpPath = remotePath.replace(/\\/g, "/");
    console.log("🔍 [SFTP] Checking exists:", sftpPath);

    return new Promise((resolve) => {
      this.sftp!.stat(sftpPath, (err) => {
        console.log("🔍 [SFTP] exists result:", !err);
        resolve(!err);
      });
    });
  }

  /**
   * Get file stats
   */
  async stat(remotePath: string): Promise<Stats> {
    if (!this.sftp) throw new Error("Not connected");
    const sftpPath = toPosixPath(remotePath);

    return new Promise((resolve, reject) => {
      this.sftp!.stat(sftpPath, (err, stats) => {
        if (err) reject(err);
        else resolve(stats!);
      });
    });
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
    // statvfs@openssh.com — có trên OpenSSH (Linux, Windows OpenSSH); server khác báo lỗi → người gọi bỏ qua bước kiểm tra
    return new Promise((resolve, reject) => {
      try {
        this.sftp!.ext_openssh_statvfs(target, (err, fs) => {
          if (err) return reject(err);
          const unit = Number(fs.f_frsize) || Number(fs.f_bsize) || 0;
          const total = Number(fs.f_blocks) * unit;
          const available = Number(fs.f_bavail) * unit;
          resolve({ total, available, used: Math.max(0, total - Number(fs.f_bfree) * unit) });
        });
      } catch (err) {
        reject(err);
      }
    });
  }
}

export default SftpConnector;
