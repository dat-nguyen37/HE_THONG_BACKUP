import { ConnectionHealthSummary } from "../../../shared/types";

interface Props {
  health: ConnectionHealthSummary | undefined;
  isFetching: boolean;
}

export default function HealthCheckInfo({ health, isFetching }: Props) {
  if (isFetching) {
    return (
      <div className="h-4 bg-surface-container-highest rounded w-1/3 animate-pulse" />
    );
  }

  if (!health) return null;

  return (
    <div className="flex items-center gap-2 text-xs text-on-surface-variant">
      <span className="material-symbols-outlined text-[14px]">schedule</span>
      Kiểm tra lần cuối:{" "}
      {health.lastCheckedAt
        ? new Date(health.lastCheckedAt).toLocaleString()
        : "Chưa có"}
      <span className="text-on-surface-variant/50">
        • Tự động kiểm tra mỗi 30 phút
      </span>
    </div>
  );
}
