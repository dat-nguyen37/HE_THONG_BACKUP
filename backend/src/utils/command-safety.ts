/**
 * Command Safety Utility
 * Kiểm tra / làm sạch giá trị do người dùng nhập trước khi đưa vào lệnh dump/restore.
 * Lệnh luôn chạy bằng spawn KHÔNG có shell, mỗi tham số là 1 phần tử argv.
 */

// Ký tự điều khiển (NUL, xuống dòng...) không bao giờ hợp lệ trong tham số dòng lệnh
const CONTROL_CHARS = /[\x00-\x1f\x7f]/;

/**
 * Chặn giá trị có thể bị tool hiểu nhầm thành option (bắt đầu bằng "-")
 * hoặc chứa ký tự điều khiển.
 */
export function assertSafeArg(field: string, value: string | undefined | null): void {
  if (value === undefined || value === null || value === "") return;
  if (value.startsWith("-")) {
    throw new Error(`Giá trị ${field} không hợp lệ: không được bắt đầu bằng "-"`);
  }
  if (CONTROL_CHARS.test(value)) {
    throw new Error(`Giá trị ${field} không hợp lệ: chứa ký tự điều khiển`);
  }
}

/**
 * Chuyển tên (vd. tên database) thành 1 thành phần tên file an toàn:
 * không có "/", "\\", "..", chỉ giữ chữ, số, "_", "-", ".".
 */
export function safeFileComponent(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9_.-]/g, "_").replace(/^\.+/, "_");
  return cleaned || "db";
}

/** Escape identifier T-SQL đặt trong [ ] */
export function escapeSqlBracketIdent(name: string): string {
  return name.replace(/]/g, "]]");
}

/** Escape chuỗi T-SQL đặt trong N'...' */
export function escapeSqlString(value: string): string {
  return value.replace(/'/g, "''");
}

/**
 * Che thông tin nhạy cảm trong danh sách tham số trước khi ghi log.
 */
export function maskArgs(args: string[]): string[] {
  return args.map((a) => {
    if (a.startsWith("--password")) return "--password=***";
    if (a.startsWith("--uri=")) return a.replace(/\/\/[^@/]*@/, "//***@");
    return a;
  });
}
