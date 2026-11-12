import { CloudSourceType } from "../../services/filesyncApi";

export const TARGET_TYPES: { value: CloudSourceType; label: string; icon: string }[] = [
  { value: "sftp", label: "SFTP", icon: "lan" },
  { value: "ftp", label: "FTP", icon: "lan" },
  { value: "s3", label: "S3 / MinIO", icon: "cloud" },
  { value: "gdrive", label: "Google Drive", icon: "add_to_drive" },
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
    summary: "Chép qua FTP (cổng 21). Mặc định không mã hoá — bật FTPS nếu máy chủ hỗ trợ, nếu không chỉ nên dùng trong mạng nội bộ.",
    servers: [
      "Windows Server có IIS FTP hoặc FileZilla Server",
      "Shared hosting chỉ cho FTP (cPanel, DirectAdmin, Plesk)",
      "Linux chạy vsftpd / ProFTPD / Pure-FTPd",
      "NAS, đầu ghi camera, thiết bị chỉ hỗ trợ FTP",
    ],
    example: "Máy chủ 192.168.1.50 · cổng 21 · tài khoản ftpuser · mật khẩu",
    note: "Máy đích có SSH thì chọn SFTP thay vì FTP. FTPS: chọn ở ô Mã hoá bên dưới.",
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
    note: "Google Drive có mục riêng; OneDrive, Dropbox chưa hỗ trợ.",
  },
  gdrive: {
    summary: "Lưu vào Google Drive qua API của Google, tự chép tiếp khi đứt mạng. Dùng được làm nguồn hoặc đích.",
    servers: [
      "Shared Drive của Google Workspace — đăng nhập bằng service account (khuyên dùng, không hết hạn)",
      "My Drive của tài khoản Google / Gmail — đăng nhập bằng nút \"Kết nối Google\"",
      "Một thư mục cụ thể — dán link thư mục vào ô Thư mục gốc",
    ],
    example: "Shared Drive ID 0ABcdEFgh… (hoặc link drive.google.com/drive/folders/…) · đường dẫn trong job: /backup/db",
    note: "Xoá file trên Drive (tuỳ chọn xoá sau khi đồng bộ) là chuyển vào thùng rác, khôi phục được trong 30 ngày. File Google Docs/Sheets không chép được.",
  },
};

/** Các bước chuẩn bị Google Drive (hiện trong form) */
export const GDRIVE_SETUP_STEPS = {
  service_account: [
    "Google Cloud Console → tạo project → APIs & Services → bật Google Drive API.",
    "IAM & Admin → Service Accounts → tạo service account → tab Keys → Add key → JSON → tải file về.",
    "Google Drive → mở Shared Drive → Quản lý thành viên → thêm email service account (vai trò Quản lý nội dung).",
    "Dán file JSON và Shared Drive ID (đoạn sau /drive/folders/ trên thanh địa chỉ) vào form.",
  ],
  oauth: [
    "Quản trị InfraHub cấu hình GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI ở backend (OAuth client loại Web application, bật Google Drive API).",
    "Bấm \"Kết nối Google\", đăng nhập và tích quyền xem/sửa Google Drive.",
    "Không chọn thư mục gốc = gốc của My Drive.",
  ],
};

export function defaultTargetPort(type: CloudSourceType): number {
  return type === "sftp" ? 22 : type === "ftp" ? 21 : 0;
}

export function targetTypeLabel(type: string): string {
  return TARGET_TYPES.find((t) => t.value === type)?.label ?? type.toUpperCase();
}

export const CONFLICT_STRATEGIES: { value: "skip" | "overwrite" | "rename" | "overwrite_changed"; label: string; description: string }[] = [
  { value: "skip", label: "Bỏ qua", description: "Giữ file đã có ở đích" },
  { value: "overwrite", label: "Ghi đè", description: "Thay file ở đích bằng file mới" },
  { value: "overwrite_changed", label: "Ghi đè nếu thay đổi", description: "Bỏ qua file giống nhau; chỉ chép file mới hoặc đổi kích thước/ngày sửa" },
  { value: "rename", label: "Đổi tên", description: "Giữ cả hai, file mới thêm hậu tố thời gian" },
];

export function conflictLabel(value: string): string {
  return CONFLICT_STRATEGIES.find((c) => c.value === value)?.label ?? value;
}

/** Gợi ý kiểu file; người dùng vẫn gõ được mẫu riêng (*.sql, backup_*.gz…) */
export const FILE_TYPE_SUGGESTIONS = [".sql", ".dump", ".bak", ".gz", ".zip", ".7z", ".rar", ".log", ".csv", ".json", ".xml", ".pdf", ".docx", ".xlsx"];
