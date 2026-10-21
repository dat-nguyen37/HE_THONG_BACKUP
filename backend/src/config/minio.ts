import {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import dotenv from "dotenv";

dotenv.config();

// MinIO Configuration (S3-compatible)
const MINIO_ENDPOINT = process.env.MINIO_ENDPOINT || "http://localhost:9000";
const MINIO_PUBLIC_ENDPOINT =
  process.env.MINIO_PUBLIC_ENDPOINT || MINIO_ENDPOINT;
const MINIO_ACCESS_KEY = process.env.MINIO_ACCESS_KEY || "minioadmin";
const MINIO_SECRET_KEY = process.env.MINIO_SECRET_KEY || "minioadmin";
const MINIO_BUCKET = process.env.MINIO_BUCKET || "webbackupmanager";
const MINIO_REGION = process.env.MINIO_REGION || "us-east-1";

/**
 * Create S3-compatible client for MinIO
 */
export const s3Client = new S3Client({
  endpoint: MINIO_ENDPOINT,
  region: MINIO_REGION,
  credentials: {
    accessKeyId: MINIO_ACCESS_KEY,
    secretAccessKey: MINIO_SECRET_KEY,
  },
  forcePathStyle: true, // Required for MinIO
  // MinIO/Docker treo → lỗi thay vì request chờ vô hạn.
  // socketTimeout là thời gian *không có dữ liệu* (không phải tổng thời gian) nên upload/tải file lớn vẫn chạy bình thường.
  requestHandler: {
    connectionTimeout: 5_000,
    socketTimeout: 120_000,
  },
});

/**
 * Client PUBLIC - chỉ dùng để tạo presigned URL cho browser tải file
 */
export const s3PublicClient = new S3Client({
  endpoint: MINIO_PUBLIC_ENDPOINT,
  region: MINIO_REGION,
  credentials: {
    accessKeyId: MINIO_ACCESS_KEY,
    secretAccessKey: MINIO_SECRET_KEY,
  },
  forcePathStyle: true,
});

export const BUCKET_NAME = MINIO_BUCKET;

/**
 * Initialize MinIO bucket if not exists
 */
export async function initMinIO(): Promise<void> {
  try {
    const { HeadBucketCommand } = await import("@aws-sdk/client-s3");
    await s3Client.send(new HeadBucketCommand({ Bucket: MINIO_BUCKET }));
    console.log(`✅ MinIO bucket '${MINIO_BUCKET}' exists`);
  } catch (error: any) {
    if (error.name === "NotFound" || error.$metadata?.httpStatusCode === 404) {
      const { CreateBucketCommand } = await import("@aws-sdk/client-s3");
      await s3Client.send(new CreateBucketCommand({ Bucket: MINIO_BUCKET }));
      console.log(`✅ MinIO bucket '${MINIO_BUCKET}' created`);
    } else {
      console.error("❌ MinIO initialization failed:", error.message);
    }
  }
}

/**
 * List files in MinIO bucket
 */
export async function listMinIOFiles(prefix?: string): Promise<any[]> {
  const command = new ListObjectsV2Command({
    Bucket: MINIO_BUCKET,
    Prefix: prefix || "",
  });

  const response = await s3Client.send(command);
  return response.Contents || [];
}

/**
 * Get file metadata from MinIO
 */
export async function getMinIOFileMetadata(key: string): Promise<any> {
  const command = new HeadObjectCommand({
    Bucket: MINIO_BUCKET,
    Key: key,
  });

  return s3Client.send(command);
}

/**
 * Generate presigned download URL
 */
export async function getMinIODownloadUrl(
  key: string,
  expiresIn = 3600,
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: MINIO_BUCKET,
    Key: key,
  });

  return getSignedUrl(s3PublicClient, command, { expiresIn });
}

/**
 * Delete file from MinIO
 */
export async function deleteMinIOFile(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: MINIO_BUCKET,
    Key: key,
  });

  await s3Client.send(command);
}

export default {
  s3Client,
  s3PublicClient,
  BUCKET_NAME,
  initMinIO,
  listMinIOFiles,
  getMinIOFileMetadata,
  getMinIODownloadUrl,
  deleteMinIOFile,
};
