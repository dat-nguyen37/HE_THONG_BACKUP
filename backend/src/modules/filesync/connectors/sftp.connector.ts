import { Client, ConnectConfig, SFTPWrapper, Stats } from "ssh2";
import { Readable } from "stream";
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

    return new Promise((resolve, reject) => {
      this.sftp!.readdir(remotePath, (err, list) => {
        if (err) {
          reject(err);
          return;
        }

        const files: SftpFileInfo[] = list.map((item) => ({
          name: item.filename,
          path: `${remotePath}/${item.filename}`.replace(/\/+/g, "/"),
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
  async downloadFile(remotePath: string): Promise<Readable> {
    if (!this.sftp) throw new Error("Not connected");

    const readStream = this.sftp.createReadStream(remotePath);
    return readStream;
  }

  /**
   * Upload file to remote
   */
  async uploadFile(remotePath: string, data: Buffer | Readable): Promise<void> {
    if (!this.sftp) throw new Error("Not connected");

    // Convert Windows path to SFTP path (forward slashes)
    const sftpPath = remotePath.replace(/\\/g, "/");
    console.log("📤 [SFTP] Uploading to:", sftpPath);

    return new Promise((resolve, reject) => {
      const writeStream = this.sftp!.createWriteStream(sftpPath);

      writeStream.on("close", () => {
        console.log("✅ [SFTP] Upload success:", remotePath);
        resolve();
      });
      writeStream.on("error", (err: any) => {
        console.log("❌ [SFTP] Upload error:", err.message);
        reject(err);
      });

      if (Buffer.isBuffer(data)) {
        writeStream.end(data);
      } else {
        data.pipe(writeStream);
      }
    });
  }

  /**
   * Delete file on remote
   */
  async deleteFile(remotePath: string): Promise<void> {
    if (!this.sftp) throw new Error("Not connected");

    return new Promise((resolve, reject) => {
      this.sftp!.unlink(remotePath, (err) => {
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

    return new Promise((resolve, reject) => {
      this.sftp!.stat(remotePath, (err, stats) => {
        if (err) reject(err);
        else resolve(stats!);
      });
    });
  }

  /**
   * Get available disk space
   */
  async getDiskSpace(): Promise<{
    total: number;
    available: number;
    used: number;
  }> {
    // SFTP doesn't have a direct way to get disk space
    // We'll use df command via exec if needed
    throw new Error("Disk space check not supported via SFTP");
  }
}

export default SftpConnector;
