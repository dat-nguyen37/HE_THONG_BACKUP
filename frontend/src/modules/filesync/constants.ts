import { CloudSourceType } from "../../services/filesyncApi";

export const TARGET_TYPES: { value: CloudSourceType; label: string; icon: string }[] = [
  { value: "sftp", label: "SFTP", icon: "lan" },
  { value: "ftp", label: "FTP", icon: "lan" },
  { value: "s3", label: "S3 / MinIO", icon: "cloud" },
];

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
