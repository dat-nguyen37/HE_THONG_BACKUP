import crypto from "crypto";
import fs from "fs";
import { Readable, Transform } from "stream";
import { pipeline } from "stream/promises";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { s3Client, BUCKET_NAME } from "../config/minio";
import { calculateFileChecksum } from "./checksum";

/**
 * S3/MinIO File Utility
 * Upload/download bằng stream — không nạp cả file vào RAM
 * (readFileSync lỗi với file > 2 GiB).
 * Upload dùng multipart: chia thành phần MULTIPART_PART_SIZE, upload song song,
 * chỉ khi mọi phần thành công S3 mới ghép thành object (lỗi → huỷ, không để file dở).
 * Không còn giới hạn 5 GB của PutObject.
 */

// 16 MB/phần × tối đa 10.000 phần ≈ 160 GB; file lớn hơn tự tăng partSize
const MULTIPART_PART_SIZE = 16 * 1024 * 1024;
const MULTIPART_QUEUE_SIZE = 4;
const S3_MAX_PARTS = 10_000;

/**
 * Upload stream/buffer lên S3 bằng multipart.
 * knownSize (nếu biết) dùng để chọn partSize đủ lớn cho file rất lớn.
 */
export async function uploadStreamToS3(
  client: S3Client,
  bucket: string,
  key: string,
  body: Readable | Buffer,
  knownSize?: number,
): Promise<void> {
  const partSize =
    knownSize && knownSize / MULTIPART_PART_SIZE > S3_MAX_PARTS - 1
      ? Math.ceil(knownSize / (S3_MAX_PARTS - 1))
      : MULTIPART_PART_SIZE;

  const upload = new Upload({
    client,
    params: {
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: "application/octet-stream",
    },
    partSize,
    queueSize: MULTIPART_QUEUE_SIZE,
    // Lỗi giữa chừng → AbortMultipartUpload, xoá các phần đã upload
    leavePartsOnError: false,
  });
  await upload.done();
}

/** Upload file local lên MinIO, trả về size + SHA256 */
export async function uploadFileToS3(
  filePath: string,
  key: string,
): Promise<{ size: number; checksum: string }> {
  const size = fs.statSync(filePath).size;
  const checksum = await calculateFileChecksum(filePath);

  await uploadStreamToS3(s3Client, BUCKET_NAME, key, fs.createReadStream(filePath), size);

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
