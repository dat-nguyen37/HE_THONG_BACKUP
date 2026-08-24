import ftp from 'basic-ftp';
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
  secure?: boolean;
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
    try {
      await this.client!.access({
        host: this.config.host,
        port: this.config.port,
        user: this.config.username,
        password: this.config.password,
        secure: this.config.secure || false,
      });
    } catch (err) {
      throw new Error(`FTP connection failed: ${err}`);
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

    try {
      const list = await this.client.list(remotePath);

      return list.map((item) => ({
        name: item.name,
        path: `${remotePath}/${item.name}`.replace(/\/+/g, '/'),
        size: item.size,
        modifiedAt: item.modifiedAt,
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

    await this.client.downloadTo(localPath, remotePath);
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
      await this.client.downloadTo(tempFile, remotePath);
      const buffer = await fs.readFile(tempFile);
      return buffer;
    } finally {
      await fs.unlink(tempFile).catch(() => {});
    }
  }

  /**
   * Upload file to remote
   */
  async uploadFile(remotePath: string, data: Buffer | Readable): Promise<void> {
    if (!this.client) throw new Error('Not connected');

    if (Buffer.isBuffer(data)) {
      await this.client.uploadFrom(data, remotePath);
    } else {
      // For streams, collect buffer first
      const chunks: Buffer[] = [];
      for await (const chunk of data) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      await this.client.uploadFrom(Buffer.concat(chunks), remotePath);
    }
  }

  /**
   * Delete file on remote
   */
  async deleteFile(remotePath: string): Promise<void> {
    if (!this.client) throw new Error('Not connected');

    await this.client.remove(remotePath);
  }

  /**
   * Create directory on remote
   */
  async mkdir(remotePath: string): Promise<void> {
    if (!this.client) throw new Error('Not connected');

    await this.client.ensureDir(remotePath);
  }

  /**
   * Check if file exists
   */
  async exists(remotePath: string): Promise<boolean> {
    if (!this.client) throw new Error('Not connected');

    try {
      await this.client.size(remotePath);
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
