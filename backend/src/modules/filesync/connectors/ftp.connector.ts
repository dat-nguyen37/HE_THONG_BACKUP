// basic-ftp không có default export (import default → undefined, mọi kết nối FTP đều lỗi)
import * as ftp from 'basic-ftp';
import { Readable } from 'stream';
import { PassThrough } from 'stream';

export interface FtpFileInfo {
  name: string;
  path: string;
  size: number;
  modifiedAt: Date;
  isDirectory: boolean;
}

export interface FtpConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  basePath?: string;
  /** true = FTPS tường minh (AUTH TLS, thường cổng 21) · 'implicit' = FTPS ngầm định (thường cổng 990) */
  secure?: boolean | 'implicit';
  /** Chấp nhận chứng chỉ tự ký (NAS nội bộ) — chỉ bật khi tin mạng nội bộ */
  allowSelfSigned?: boolean;
}

/** Chuẩn hoá đường dẫn FTP sang dấu "/" (kể cả đường dẫn Windows có "\") */
function toPosixPath(p: string): string {
  return p.trim().replace(/\\/g, '/').replace(/\/+/g, '/');
}

/**
 * FTP Connector
 * Handle FTP connections and file operations
 */
class FtpConnector {
  private client: ftp.Client | null = null;
  private config: FtpConfig;

  constructor(config: FtpConfig) {
    this.config = config;
    this.client = new ftp.Client(30_000);
  }

  /**
   * Connect to FTP server
   */
  async connect(): Promise<void> {
    // Cho phép kết nối lại sau disconnect()/mất kết nối
    if (!this.client || this.client.closed) {
      this.client = new ftp.Client(30_000);
    }
    try {
      await this.client.access({
        host: this.config.host,
        port: this.config.port,
        user: this.config.username,
        password: this.config.password,
        secure: this.config.secure || false,
        ...(this.config.secure && this.config.allowSelfSigned ? { secureOptions: { rejectUnauthorized: false } } : {}),
      });
    } catch (err: any) {
      const msg = String(err?.message || err);
      if (this.config.secure && /self[- ]signed|certificate|unable to verify/i.test(msg)) {
        throw new Error(`FTPS: chứng chỉ TLS của máy chủ không hợp lệ (${msg}). Nếu là NAS nội bộ dùng chứng chỉ tự ký, bật "Chấp nhận chứng chỉ tự ký".`);
      }
      throw new Error(`FTP connection failed: ${msg}`);
    }
  }

  /**
   * Disconnect from FTP server
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      this.client.close();
      this.client = null;
    }
  }

  /**
   * List files in directory
   */
  async listFiles(remotePath: string): Promise<FtpFileInfo[]> {
    if (!this.client) throw new Error('Not connected');
    const ftpPath = toPosixPath(remotePath);

    try {
      const list = await this.client.list(ftpPath);

      return list.map((item) => ({
        name: item.name,
        path: `${ftpPath}/${item.name}`.replace(/\/+/g, '/'),
        size: item.size,
        modifiedAt: item.modifiedAt || new Date(),
        isDirectory: item.isDirectory,
      }));
    } catch (err) {
      throw new Error(`FTP list failed: ${err}`);
    }
  }

  /**
   * Download file from remote to local path
   */
  async downloadFile(remotePath: string, localPath: string): Promise<void> {
    if (!this.client) throw new Error('Not connected');

    await this.client.downloadTo(localPath, toPosixPath(remotePath));
  }

  /**
   * Mở stream đọc file từ FTP (không tải cả file vào RAM/đĩa).
   * done resolve khi FTP báo truyền xong — phải chờ trước lệnh FTP kế tiếp
   * vì basic-ftp chỉ chạy 1 lệnh tại một thời điểm trên mỗi kết nối.
   */
  async openReadStream(remotePath: string, startAt = 0): Promise<{ stream: Readable; done: Promise<void> }> {
    if (!this.client) throw new Error('Not connected');

    const stream = new PassThrough();
    const done = this.client
      .downloadTo(stream, toPosixPath(remotePath), startAt)
      .then(() => undefined)
      .catch((err) => {
        stream.destroy(err);
        throw err;
      });
    // Tránh unhandled rejection nếu người gọi chỉ chờ phía stream
    done.catch(() => {});
    return { stream, done };
  }

  /**
   * Download file to buffer
   */
  async downloadToBuffer(remotePath: string): Promise<Buffer> {
    if (!this.client) throw new Error('Not connected');

    // Create temp file, download, read, then delete
    const os = require('os');
    const path = require('path');
    const fs = require('fs').promises;

    const tempDir = os.tmpdir();
    const tempFile = path.join(tempDir, `ftp-${Date.now()}-${Math.random().toString(36).slice(2)}`);

    try {
      await this.client.downloadTo(tempFile, toPosixPath(remotePath));
      const buffer = await fs.readFile(tempFile);
      return buffer;
    } finally {
      await fs.unlink(tempFile).catch(() => {});
    }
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
    if (!this.client) throw new Error('Not connected');
    const ftpPath = toPosixPath(remotePath);

    const stream = Buffer.isBuffer(data) ? Readable.from([data]) : data;
    if (appendAt > 0) {
      // Nối tiếp vào file đang dở (lệnh APPE)
      await this.client.appendFrom(stream, ftpPath);
    } else {
      await this.client.uploadFrom(stream, ftpPath);
    }
  }

  /**
   * Đổi tên (ghi đè đích nếu đã tồn tại)
   */
  async rename(fromPath: string, toPath: string): Promise<void> {
    if (!this.client) throw new Error('Not connected');
    const from = toPosixPath(fromPath);
    const to = toPosixPath(toPath);
    // Nhiều FTP server không cho rename đè → xoá đích trước
    if (await this.exists(to)) {
      await this.client.remove(to);
    }
    await this.client.rename(from, to);
  }

  /**
   * Kích thước file (null nếu không tồn tại)
   */
  async getSize(remotePath: string): Promise<number | null> {
    if (!this.client) throw new Error('Not connected');
    try {
      return await this.client.size(toPosixPath(remotePath));
    } catch {
      return null;
    }
  }

  /**
   * Delete file on remote
   */
  async deleteFile(remotePath: string): Promise<void> {
    if (!this.client) throw new Error('Not connected');

    await this.client.remove(toPosixPath(remotePath));
  }

  /**
   * Create directory on remote
   */
  async mkdir(remotePath: string): Promise<void> {
    if (!this.client) throw new Error('Not connected');

    // ensureDir tạo đệ quy nhưng đổi thư mục làm việc → trả lại như cũ
    const previousDir = await this.client.pwd();
    await this.client.ensureDir(toPosixPath(remotePath));
    await this.client.cd(previousDir);
  }

  /**
   * Check if file exists
   */
  async exists(remotePath: string): Promise<boolean> {
    if (!this.client) throw new Error('Not connected');

    try {
      await this.client.size(toPosixPath(remotePath));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get available disk space
   */
  async getDiskSpace(): Promise<{ total: number; available: number; used: number }> {
    // FTP doesn't have a standard way to get disk space
    throw new Error('Disk space check not supported via FTP');
  }
}

export default FtpConnector;
