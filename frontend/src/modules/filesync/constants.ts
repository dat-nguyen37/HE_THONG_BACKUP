import { CloudSourceType } from "../../services/filesyncApi";

export const TARGET_TYPES: { value: CloudSourceType; label: string; icon: string }[] = [
  { value: "sftp", label: "SFTP", icon: "lan" },
  { value: "ftp", label: "FTP", icon: "lan" },
  { value: "s3", label: "S3 / MinIO", icon: "cloud" },
];

/** Hướng dẫn chọn giao thức: loại máy chủ nào dùng được + ví dụ điền form */
export const TARGET_TYPE_GUIDE: Record<CloudSourceType, { summary: string; servers: string[]; example: string; note?: string }> = {
  sftp: {
    summary: "Chép qua SSH (cổng 22), đường truyền được mã hoá, tự chép tiếp file đang dở. Nên dùng khi máy đích có SSH.",
    servers: [
      "VPS / máy chủ Linux (Ubuntu, Debian, CentOS, AlmaLinux) — có sẵn OpenSSH",
      "Windows Server 2019+ / Windows 10–11 — bật OpenSSH Server (Settings → Optional features)",
      "NAS Synology, QNAP, TrueNAS — bật dịch vụ SFTP/SSH",
      "Hosting có quyền SSH (cPanel, DirectAdmin bật SSH access)",
    ],
    example: "Máy chủ 103.12.34.56 · cổng 22 · tài khoản backup · mật khẩu hoặc private key",
  },
  ftp: {
    summary: "Chép qua FTP (cổng 21). Không mã hoá — mật khẩu và dữ liệu đi dạng rõ, chỉ nên dùng trong mạng nội bộ.",
    servers: [
      "Windows Server có IIS FTP hoặc FileZilla Server",
      "Shared hosting chỉ cho FTP (cPanel, DirectAdmin, Plesk)",
      "Linux chạy vsftpd / ProFTPD / Pure-FTPd",
      "NAS, đầu ghi camera, thiết bị chỉ hỗ trợ FTP",
    ],
    example: "Máy chủ 192.168.1.50 · cổng 21 · tài khoản ftpuser · mật khẩu",
    note: "Máy đích có SSH thì chọn SFTP thay vì FTP.",
  },
  s3: {
    summary: "Lưu vào bucket của dịch vụ lưu trữ đối tượng tương thích S3. Không cần máy chủ riêng.",
    servers: [
      "AWS S3 — để trống Endpoint",
      "MinIO tự dựng — Endpoint http://ip-minio:9000",
      "Cloudflare R2, Wasabi, Backblaze B2, DigitalOcean Spaces",
      "Object Storage trong nước tương thích S3 (Viettel, VNG, FPT, BizFly Cloud…)",
    ],
    example: "Bucket ecotel-backup · region us-east-1 · Endpoint https://s3.example.com · Access key / Secret key",
    note: "Google Drive, OneDrive, Dropbox không dùng giao thức S3 — chưa hỗ trợ trực tiếp.",
  },
};

export function defaultTargetPort(type: CloudSourceType): number {
  return type === "sftp" ? 22 : type === "ftp" ? 21 : 0;
}

export function targetTypeLabel(type: string): string {
  return TARGET_TYPES.find((t) => t.value === type)?.label ?? type.toUpperCase();
}

export const CONFLICT_STRATEGIES: { value: "skip" | "overwrite" | "rename"; label: string; description: string }[] = [
  { value: "skip", label: "Bỏ qua", description: "Giữ file đã có ở đích" },
  { value: "overwrite", label: "Ghi đè", description: "Thay file ở đích bằng file mới" },
  { value: "rename", label: "Đổi tên", description: "Giữ cả hai, file mới thêm hậu tố thời gian" },
];

export function conflictLabel(value: string): string {
  return CONFLICT_STRATEGIES.find((c) => c.value === value)?.label ?? value;
}

/** Gợi ý kiểu file; người dùng vẫn gõ được mẫu riêng (*.sql, backup_*.gz…) */
export const FILE_TYPE_SUGGESTIONS = [".sql", ".dump", ".bak", ".gz", ".zip", ".7z", ".rar", ".log", ".csv", ".json", ".xml", ".pdf", ".docx", ".xlsx"];
