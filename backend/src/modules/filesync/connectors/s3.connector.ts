import {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  ObjectCannedACL,
} from '@aws-sdk/client-s3';
import { Readable } from 'stream';
import { finished } from 'stream/promises';
import { uploadStreamToS3 } from '../../../utils/s3-file';

export interface S3FileInfo {
  name: string;
  path: string;
  size: number;
  modifiedAt: Date;
  isDirectory: boolean;
}

export interface S3Config {
  region: string;
  accessKey: string;
  secretKey: string;
  bucket: string;
  endpoint?: string;  // For S3-compatible (MinIO, etc.)
  basePath?: string;
}

/**
 * S3 Connector
 * Handle S3/S3-compatible connections and file operations
 */
class S3Connector {
  private client: S3Client | null = null;
  private config: S3Config;

  constructor(config: S3Config) {
    this.config = config;
  }

  /**
   * Connect to S3
   */
  async connect(): Promise<void> {
    const clientConfig: any = {
      region: this.config.region,
      credentials: {
        accessKeyId: this.config.accessKey,
        secretAccessKey: this.config.secretKey,
      },
    };

    // For S3-compatible services (MinIO, etc.)
    if (this.config.endpoint) {
      clientConfig.endpoint = this.config.endpoint;
      clientConfig.forcePathStyle = true;
    }

    this.client = new S3Client(clientConfig);

    // Test connection by listing objects
    try {
      const command = new ListObjectsV2Command({
        Bucket: this.config.bucket,
        MaxKeys: 1,
      });
      await this.client.send(command);
    } catch (err: any) {
      this.client = null;
      throw new Error(`Kết nối S3 thất bại: ${err.message}`);
    }
  }

  /**
   * Disconnect from S3
   */
  async disconnect(): Promise<void> {
    this.client = null;
  }

  /**
   * List files in bucket/prefix
   */
  async listFiles(remotePath: string): Promise<S3FileInfo[]> {
    if (!this.client) throw new Error('Not connected');

    // Xử lý path: bỏ leading /, giữ nguyên trailing /
    let prefix = remotePath.startsWith('/') ? remotePath.slice(1) : remotePath;
    // Nếu path đã có trailing / thì không thêm nữa
    const normalizedPrefix = prefix ? (prefix.endsWith('/') ? prefix : `${prefix}/`) : '';

    console.log('🔍 [S3] Listing files - Bucket:', this.config.bucket, '| Prefix:', normalizedPrefix || '(root)');

    const files: S3FileInfo[] = [];

    // Mỗi lần S3 trả tối đa 1000 object → lặp theo ContinuationToken để lấy đủ
    let continuationToken: string | undefined;
    do {
      const command = new ListObjectsV2Command({
        Bucket: this.config.bucket,
        Prefix: normalizedPrefix,
        Delimiter: '/',
        ContinuationToken: continuationToken,
      });

      const response = await this.client.send(command);

      // Process files
      if (response.Contents) {
        for (const item of response.Contents) {
          if (item.Key && item.Key !== normalizedPrefix) {
            const name = item.Key.replace(normalizedPrefix, '').split('/')[0];
            if (name) {
              files.push({
                name,
                path: item.Key,
                size: item.Size || 0,
                modifiedAt: item.LastModified || new Date(),
                isDirectory: false,
              });
            }
          }
        }
      }

      // Process "directories" (common prefixes)
      if (response.CommonPrefixes) {
        for (const prefix of response.CommonPrefixes) {
          if (prefix.Prefix) {
            const name = prefix.Prefix.replace(normalizedPrefix, '').replace(/\/$/, '');
            if (name) {
              files.push({
                name,
                path: prefix.Prefix,
                size: 0,
                modifiedAt: new Date(),
                isDirectory: true,
              });
            }
          }
        }
      }

      continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
    } while (continuationToken);

    return files;
  }

  /**
   * Download file from S3
   */
  async downloadFile(remotePath: string, startAt = 0): Promise<Readable> {
    if (!this.client) throw new Error('Not connected');

    const key = remotePath.startsWith('/') ? remotePath.slice(1) : remotePath;

    const command = new GetObjectCommand({
      Bucket: this.config.bucket,
      Key: key,
      // Đọc tiếp từ byte startAt (nối tiếp khi đứt mạng)
      ...(startAt > 0 ? { Range: `bytes=${startAt}-` } : {}),
    });

    const response = await this.client.send(command);

    if (response.Body instanceof Readable) {
      return response.Body;
    }

    throw new Error('Unexpected response body type');
  }

  /**
   * Mở stream đọc file + promise báo khi đọc xong (dùng chung interface với SFTP/FTP)
   */
  async openReadStream(remotePath: string, startAt = 0): Promise<{ stream: Readable; done: Promise<void> }> {
    const stream = await this.downloadFile(remotePath, startAt);
    return { stream, done: finished(stream) };
  }

  /**
   * Download file to buffer
   */
  async downloadToBuffer(remotePath: string): Promise<Buffer> {
    const stream = await this.downloadFile(remotePath);
    const chunks: Buffer[] = [];

    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    return Buffer.concat(chunks);
  }

  /**
   * Upload file to S3
   */
  async uploadFile(
    remotePath: string,
    data: Buffer | Readable,
    knownSize?: number,
    appendAt = 0,
  ): Promise<void> {
    if (!this.client) throw new Error('Not connected');
    if (appendAt > 0) throw new Error('S3 không hỗ trợ ghi nối tiếp');

    const key = remotePath.startsWith('/') ? remotePath.slice(1) : remotePath;

    // Multipart: stream được chia phần upload dần, object chỉ xuất hiện khi mọi phần thành công
    await uploadStreamToS3(this.client, this.config.bucket, key, data, knownSize);
  }

  /**
   * S3 không có rename → copy + delete. Engine không dùng với S3
   * (multipart đã đảm bảo không có object dở dang).
   */
  async rename(fromPath: string, toPath: string): Promise<void> {
    throw new Error(`S3 không hỗ trợ rename (${fromPath} → ${toPath})`);
  }

  /**
   * Kích thước object (null nếu không tồn tại)
   */
  async getSize(remotePath: string): Promise<number | null> {
    if (!this.client) throw new Error('Not connected');
    const key = remotePath.startsWith('/') ? remotePath.slice(1) : remotePath;
    try {
      const res = await this.client.send(new HeadObjectCommand({ Bucket: this.config.bucket, Key: key }));
      return res.ContentLength ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Delete file on S3
   */
  async deleteFile(remotePath: string): Promise<void> {
    if (!this.client) throw new Error('Not connected');

    const key = remotePath.startsWith('/') ? remotePath.slice(1) : remotePath;

    const command = new DeleteObjectCommand({
      Bucket: this.config.bucket,
      Key: key,
    });

    await this.client.send(command);
  }

  /**
   * Create "directory" on S3 (S3 doesn't have real directories)
   */
  async mkdir(remotePath: string): Promise<void> {
    // S3 doesn't have real directories
    // We can create a zero-byte object with trailing slash
    if (!this.client) throw new Error('Not connected');

    const key = remotePath.startsWith('/') ? remotePath.slice(1) : remotePath;
    const normalizedKey = key.endsWith('/') ? key : `${key}/`;

    const command = new PutObjectCommand({
      Bucket: this.config.bucket,
      Key: normalizedKey,
      Body: '',
    });

    await this.client.send(command);
  }

  /**
   * Check if file exists
   */
  async exists(remotePath: string): Promise<boolean> {
    if (!this.client) throw new Error('Not connected');

    const key = remotePath.startsWith('/') ? remotePath.slice(1) : remotePath;

    try {
      const command = new HeadObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      });

      await this.client.send(command);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get available disk space (not applicable for S3)
   */
  async getDiskSpace(): Promise<{ total: number; available: number; used: number }> {
    // S3 is virtually unlimited
    return {
      total: Infinity,
      available: Infinity,
      used: 0,
    };
  }
}

export default S3Connector;
