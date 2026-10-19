/** Các bước của một lần sao lưu (thứ tự hiển thị trên thanh tiến trình) */
export const BACKUP_STAGES = [
  { key: "dumping", label: "Dump dữ liệu", description: "Xuất CSDL ra file tạm" },
  { key: "compressing", label: "Nén", description: "Nén bản dump" },
  { key: "uploading", label: "Tải lên MinIO", description: "Tải lên theo từng phần và tính SHA-256" },
] as const;

export const BACKUP_TYPE_LABEL: Record<string, string> = {
  manual: "Thủ công",
  scheduled: "Theo lịch",
};

/** Gợi ý tần suất cho lịch chạy (giờ Việt Nam) */
export const CRON_PRESETS = [
  { value: "0 2 * * *", label: "Hằng ngày lúc 02:00" },
  { value: "0 */6 * * *", label: "Mỗi 6 giờ" },
  { value: "0 */12 * * *", label: "Mỗi 12 giờ" },
  { value: "0 * * * *", label: "Mỗi giờ" },
  { value: "0 2 * * 1-5", label: "Thứ 2 – Thứ 6 lúc 02:00" },
  { value: "0 2 * * 0", label: "Chủ nhật hằng tuần lúc 02:00" },
  { value: "0 2 1 * *", label: "Ngày 1 hằng tháng lúc 02:00" },
];
