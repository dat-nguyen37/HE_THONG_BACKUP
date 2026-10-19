import {
  DEFAULT_JWT_SECRET,
  DEFAULT_JWT_REFRESH_SECRET,
} from "../modules/auth/services/token.service";
import { isUsingDefaultEncryptionKey } from "../modules/connection/services/encryption.service";

/**
 * Kiểm tra secret khi khởi động.
 * - JWT_SECRET / JWT_REFRESH_SECRET: production thiếu hoặc dùng giá trị mặc định → dừng server.
 *   (Đổi JWT secret chỉ làm user phải đăng nhập lại, không mất dữ liệu.)
 * - ENCRYPTION_KEY: chỉ cảnh báo, vì dữ liệu đã mã hoá bằng khoá mặc định cũ
 *   phải được mã hoá lại bằng scripts/rotate-encryption-key.ts trước khi đổi khoá.
 */
export function checkSecurityConfig(): void {
  const isProduction = process.env.NODE_ENV === "production";
  const problems: string[] = [];

  const jwt = process.env.JWT_SECRET;
  const jwtRefresh = process.env.JWT_REFRESH_SECRET;

  if (!jwt || jwt === DEFAULT_JWT_SECRET) problems.push("JWT_SECRET chưa đặt hoặc đang dùng giá trị mặc định");
  if (!jwtRefresh || jwtRefresh === DEFAULT_JWT_REFRESH_SECRET) problems.push("JWT_REFRESH_SECRET chưa đặt hoặc đang dùng giá trị mặc định");
  if (jwt && jwtRefresh && jwt === jwtRefresh) problems.push("JWT_SECRET và JWT_REFRESH_SECRET không được trùng nhau");

  if (problems.length > 0) {
    if (isProduction) {
      throw new Error(`Cấu hình bảo mật không hợp lệ:\n - ${problems.join("\n - ")}`);
    }
    console.warn(`⚠️  [security] ${problems.join("; ")} (chấp nhận vì NODE_ENV != production)`);
  }

  if (isUsingDefaultEncryptionKey()) {
    console.warn(
      "⚠️  [security] ENCRYPTION_KEY chưa đặt — mật khẩu DB/SSH/SMTP/2FA đang được mã hoá bằng khoá mặc định công khai.\n" +
        "    Cách khắc phục: tạo khoá mới (openssl rand -hex 16 → 32 ký tự), chạy\n" +
        "    NEW_ENCRYPTION_KEY=<khoá mới> node dist/scripts/rotate-encryption-key.js --apply\n" +
        "    rồi đặt ENCRYPTION_KEY=<khoá mới> trong .env và khởi động lại.",
    );
  }
}
