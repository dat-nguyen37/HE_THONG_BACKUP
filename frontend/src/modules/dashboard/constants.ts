export const ACTIVITY_ICONS: Record<
  string,
  { icon: string; color: string; bg: string }
> = {
  "backup-completed": {
    icon: "check_circle",
    color: "text-green-500",
    bg: "bg-green-500/10",
  },
  "backup-failed": { icon: "error", color: "text-error", bg: "bg-error/10" },
  "backup-dumping": {
    icon: "cloud_upload",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  "restore-completed": {
    icon: "history",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  "restore-failed": { icon: "error", color: "text-error", bg: "bg-error/10" },
};

export const DB_TYPE_COLORS: Record<string, string> = {
  postgresql: "#336791",
  mysql: "#00758f",
  mongodb: "#47a248",
  mssql: "#cc2927",
};

export function getActivityIcon(type: string, status: string) {
  return (
    ACTIVITY_ICONS[`${type}-${status}`] || {
      icon: "schedule",
      color: "text-on-surface-variant",
      bg: "bg-on-surface-variant/10",
    }
  );
}
