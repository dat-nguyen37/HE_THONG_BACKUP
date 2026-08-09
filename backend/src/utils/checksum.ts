import crypto from "crypto";
import fs from "fs";

/**
 * Checksum Utility
 * Tính và verify SHA256 checksum cho backup files
 */

/**
 * Tính SHA256 checksum của file
 */
export function calculateFileChecksum(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(filePath);

    stream.on("data", (data) => hash.update(data));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

/**
 * Tính SHA256 checksum của buffer
 */
export function calculateBufferChecksum(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

/**
 * Verify checksum của file
 */
export async function verifyFileChecksum(
  filePath: string,
  expectedChecksum: string,
): Promise<boolean> {
  const actualChecksum = await calculateFileChecksum(filePath);
  return actualChecksum === expectedChecksum;
}

/**
 * Verify checksum của buffer
 */
export function verifyBufferChecksum(
  buffer: Buffer,
  expectedChecksum: string,
): boolean {
  const actualChecksum = calculateBufferChecksum(buffer);
  return actualChecksum === expectedChecksum;
}
