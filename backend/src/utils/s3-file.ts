import crypto from "crypto";
import fs from "fs";
import { Readable, Transform } from "stream";
import { pipeline } from "stream/promises";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client, BUCKET_NAME } from "../config/minio";
import { calculateFileChecksum } from "./checksum";

/**
 * S3/MinIO File Utility
 * Upload/download bằng stream — không nạp cả file vào RAM
 * (readFileSync lỗi với file > 2 GiB).
 * Giới hạn: PutObject một lần tối đa 5 GB.
 */

/** Upload file local lên MinIO, trả về size + SHA256 */
export async function uploadFileToS3(
  filePath: string,
  key: string,
): Promise<{ size: number; checksum: string }> {
  const size = fs.statSync(filePath).size;
  const checksum = await calculateFileChecksum(filePath);

  await s3Client.send(
    new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: fs.createReadStream(filePath),
      ContentLength: size,
      ContentType: "application/octet-stream",
    }),
  );

  return { size, checksum };
}

/** Tải object từ MinIO về file local, trả về size + SHA256 */
export async function downloadS3ToFile(
  key: string,
  filePath: string,
): Promise<{ size: number; checksum: string }> {
  const response = await s3Client.send(
    new GetObjectCommand({ Bucket: BUCKET_NAME, Key: key }),
  );
  if (!response.Body) {
    throw new Error(`No data returned for S3 key: ${key}`);
  }

  const hash = crypto.createHash("sha256");
  let size = 0;
  const hasher = new Transform({
    transform(chunk, _enc, cb) {
      hash.update(chunk);
      size += chunk.length;
      cb(null, chunk);
    },
  });

  await pipeline(response.Body as Readable, hasher, fs.createWriteStream(filePath));
  return { size, checksum: hash.digest("hex") };
}

/** Đọc vài byte đầu file (vd. kiểm tra magic bytes gzip) */
export function readFileHead(filePath: string, length: number): Buffer {
  const fd = fs.openSync(filePath, "r");
  try {
    const buffer = Buffer.alloc(length);
    const bytesRead = fs.readSync(fd, buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    fs.closeSync(fd);
  }
}
