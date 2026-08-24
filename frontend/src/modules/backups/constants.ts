export const BACKUP_STATUS_MAP: Record<
  string,
  { label: string; color: string; dotColor: string }
> = {
  pending: {
    label: "Đang chờ",
    color: "text-on-surface-variant",
    dotColor: "bg-on-surface-variant",
  },
  dumping: {
    label: "Đang sao chép",
    color: "text-primary",
    dotColor: "bg-primary",
  },
  compressing: {
    label: "Đang nén",
    color: "text-primary",
    dotColor: "bg-primary",
  },
  uploading: {
    label: "Đang tải lên",
    color: "text-primary",
    dotColor: "bg-primary",
  },
  completed: {
    label: "Thành công",
    color: "text-green-500",
    dotColor: "bg-green-500",
  },
  failed: { label: "Thất bại", color: "text-error", dotColor: "bg-error" },
  cancelled: {
    label: "Đã hủy",
    color: "text-on-surface-variant",
    dotColor: "bg-on-surface-variant",
  },
};

export const BACKUP_STATUS_DETAIL: Record<
  string,
  { label: string; color: string; bgColor: string; dotColor: string }
> = {
  pending: {
    label: "Pending",
    color: "text-on-surface-variant",
    bgColor: "bg-on-surface-variant/10",
    dotColor: "bg-on-surface-variant",
  },
  dumping: {
    label: "Dumping data...",
    color: "text-primary",
    bgColor: "bg-primary/10",
    dotColor: "bg-primary",
  },
  compressing: {
    label: "Compressing...",
    color: "text-primary",
    bgColor: "bg-primary/10",
    dotColor: "bg-primary",
  },
  uploading: {
    label: "Uploading...",
    color: "text-primary",
    bgColor: "bg-primary/10",
    dotColor: "bg-primary",
  },
  completed: {
    label: "Completed",
    color: "text-green-500",
    bgColor: "bg-green-500/10",
    dotColor: "bg-green-500",
  },
  failed: {
    label: "Failed",
    color: "text-error",
    bgColor: "bg-error/10",
    dotColor: "bg-error",
  },
  cancelled: {
    label: "Cancelled",
    color: "text-on-surface-variant",
    bgColor: "bg-on-surface-variant/10",
    dotColor: "bg-on-surface-variant",
  },
};

export const SCHEDULE_STATUS_COLORS: Record<
  string,
  { text: string; bg: string }
> = {
  completed: { text: "text-green-500", bg: "bg-green-500/10" },
  failed: { text: "text-error", bg: "bg-error/10" },
  skipped: { text: "text-on-surface-variant", bg: "bg-on-surface-variant/10" },
};

export const BACKUP_STAGES = [
  { key: "dumping", label: "Dump data" },
  { key: "compressing", label: "Compress file" },
  { key: "uploading", label: "Upload to storage" },
];

export const RUNNING_STATUSES = [
  "pending",
  "dumping",
  "compressing",
  "uploading",
];
