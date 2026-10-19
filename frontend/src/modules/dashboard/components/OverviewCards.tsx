import { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { DashboardOverview, ConnectionHealthSummary } from "../../../services/dashboardApi";
import { formatFileSize, formatNumber } from "../../../shared/utils/format";
import Icon from "../../../shared/components/Icon";
import { Skeleton } from "../../../shared/components/States";
import { cn } from "../../../shared/utils/cn";

interface Props {
  overview: DashboardOverview | undefined;
  health: ConnectionHealthSummary | undefined;
}

function KpiCard({ label, icon, value, to, children }: { label: string; icon: string; value: ReactNode; to: string; children?: ReactNode }) {
  return (
    <Link
      to={to}
      className="group bg-surface-container-low border border-outline-variant rounded-lg p-4 sm:p-5 flex flex-col gap-1 min-w-0 hover:bg-surface-container transition-colors duration-150"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-body-sm text-on-surface-variant truncate">{label}</span>
        <Icon name={icon} size={20} className="text-outline group-hover:text-primary transition-colors" />
      </div>
      <p className="text-headline-lg-mobile sm:text-headline-lg text-on-surface tabular-nums truncate">{value}</p>
      <div className="text-body-sm text-on-surface-variant min-h-[18px]">{children}</div>
    </Link>
  );
}

/** Số đang hoạt động / lỗi — chữ + màu, không chỉ chấm màu */
function UpDown({ up, down }: { up: number; down: number }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
      <span className={up > 0 ? "text-success" : undefined}>{up} hoạt động</span>
      {down > 0 && <span className="text-error">{down} mất kết nối</span>}
    </span>
  );
}

export default function OverviewCards({ overview, health }: Props) {
  if (!overview) return <OverviewCardsSkeleton />;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <KpiCard label="Kết nối CSDL" icon="database" to="/connections" value={formatNumber(health?.dbTotal ?? overview.totalConnections)}>
        {health && <UpDown up={health.dbConnected} down={health.dbDisconnected} />}
      </KpiCard>
      <KpiCard label="Máy chủ SSH" icon="dns" to="/servers" value={formatNumber(health?.sshTotal ?? 0)}>
        {health && health.sshTotal > 0 ? <UpDown up={health.sshConnected} down={health.sshDisconnected} /> : "Chưa có máy chủ"}
      </KpiCard>
      <KpiCard label="Bản sao lưu" icon="backup" to="/files" value={formatNumber(overview.totalBackups)}>
        <span className={cn(overview.backupsLast24h > 0 && "text-on-surface")}>+{formatNumber(overview.backupsLast24h)}</span> trong 24 giờ
      </KpiCard>
      <KpiCard label="Dung lượng" icon="hard_drive" to="/files" value={formatFileSize(overview.totalStorageBytes)}>
        Tổng các bản sao lưu
      </KpiCard>
    </div>
  );
}

export function OverviewCardsSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-busy="true">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-surface-container-low border border-outline-variant rounded-lg p-5 flex flex-col gap-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-28" />
        </div>
      ))}
    </div>
  );
}
