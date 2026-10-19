/** Các bước của một lần khôi phục (khớp currentStage / status ở backend) */
export const RESTORE_STAGES = [
  { key: "downloading", label: "Tải bản sao lưu", description: "Tải từ MinIO và kiểm tra checksum" },
  { key: "creating_safety_snapshot", label: "Snapshot an toàn", description: "Sao lưu CSDL đích trước khi ghi đè" },
  { key: "restoring", label: "Khôi phục", description: "Ghi dữ liệu vào CSDL đích" },
] as const;

/** Từ bước "restoring" trở đi không huỷ được nữa (CSDL đích đang bị ghi) */
export function canCancelRestore(status: string | null | undefined): boolean {
  return status === "pending" || status === "downloading" || status === "creating_safety_snapshot";
}
