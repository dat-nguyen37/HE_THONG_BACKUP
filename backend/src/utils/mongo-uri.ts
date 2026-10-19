import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

/**
 * MongoDB URI Utility
 * URI lưu trong DB / trả về API KHÔNG chứa mật khẩu; mật khẩu được mã hoá riêng
 * (passwordEncrypted) và chỉ ghép lại vào URI ngay trước khi kết nối.
 */

/** Bỏ mật khẩu khỏi URI (giữ username). URI không parse được → trả nguyên. */
export function stripUriPassword(uri: string | null | undefined): string | null {
  if (!uri) return uri ?? null;
  try {
    const url = new URL(uri);
    if (!url.password) return uri;
    url.password = "";
    return url.toString();
  } catch {
    return uri;
  }
}

/** Ghép mật khẩu (đã giải mã) vào URI để kết nối. */
export function withUriPassword(
  uri: string | null | undefined,
  password: string | null | undefined,
): string | undefined {
  if (!uri) return undefined;
  if (!password) return uri;
  try {
    const url = new URL(uri);
    if (!url.username) return uri;
    url.password = encodeURIComponent(password);
    return url.toString();
  } catch {
    return uri;
  }
}

/**
 * Ghi file cấu hình YAML tạm cho mongodump/mongorestore (`--config`) chứa mật khẩu/URI.
 * Truyền qua argv (`--password=`, `--uri=` có mật khẩu) thì bất kỳ ai chạy `ps` trên máy đều thấy.
 * File tạo với quyền 0600; người gọi PHẢI xoá bằng hàm cleanup trả về sau khi lệnh chạy xong.
 */
export function writeMongoToolConfig(values: { password?: string; uri?: string }): {
  configPath: string;
  cleanup: () => void;
} {
  const lines = Object.entries(values)
    .filter(([, v]) => v)
    // Chuỗi JSON là scalar double-quoted hợp lệ trong YAML → an toàn với ký tự đặc biệt
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
  const configPath = path.join(os.tmpdir(), `mongo-tool-${crypto.randomBytes(8).toString("hex")}.yaml`);
  fs.writeFileSync(configPath, lines.join("\n") + "\n", { encoding: "utf8", mode: 0o600 });
  return {
    configPath,
    cleanup: () => fs.rmSync(configPath, { force: true }),
  };
}
