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

    const command = new ListObjectsV2Command({
      Bucket: this.config.bucket,
      Prefix: normalizedPrefix,
      Delimiter: '/',
    });

    const response = await this.client.send(command);
    const files: S3FileInfo[] = [];

    console.log('📊 [S3] Response - Contents:', response.Contents?.length || 0, '| CommonPrefixes:', response.CommonPrefixes?.length || 0, '| IsTruncated:', response.IsTruncated);

    // Process files
    if (response.Contents) {
      for (const item of response.Contents) {
        if (item.Key && item.Key !== normalizedPrefix) {
          const name = item.Key.replace(normalizedPrefix, '').split('/')[0];
          if (name) {
            console.log('  📄 [S3] File:', name, '| Size:', item.Size, '| Key:', item.Key);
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
            console.log('  📁 [S3] Directory:', name, '| Path:', prefix.Prefix);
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

    return files;
  }

  /**
   * Download file from S3
   */
  async downloadFile(remotePath: string): Promise<Readable> {
    if (!this.client) throw new Error('Not connected');

    const key = remotePath.startsWith('/') ? remotePath.slice(1) : remotePath;

    const command = new GetObjectCommand({
      Bucket: this.config.bucket,
      Key: key,
    });

    const response = await this.client.send(command);

    if (response.Body instanceof Readable) {
      return response.Body;
    }

    throw new Error('Unexpected response body type');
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
  async uploadFile(remotePath: string, data: Buffer | Readable): Promise<void> {
    if (!this.client) throw new Error('Not connected');

    const key = remotePath.startsWith('/') ? remotePath.slice(1) : remotePath;

    let body: Buffer | Readable;
    if (Buffer.isBuffer(data)) {
      body = data;
    } else {
      const chunks: Buffer[] = [];
      for await (const chunk of data) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      body = Buffer.concat(chunks);
    }

    const command = new PutObjectCommand({
      Bucket: this.config.bucket,
      Key: key,
      Body: body,
    });

    await this.client.send(command);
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
