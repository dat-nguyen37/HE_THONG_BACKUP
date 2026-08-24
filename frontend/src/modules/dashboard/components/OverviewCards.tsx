import { DashboardOverview, ConnectionHealthSummary } from "../../../shared/types";
import { formatFileSize as formatBytes } from "../../../shared/utils/format";
import OverviewCardsSkeleton from "./OverviewCardsSkeleton";

interface Props {
  overview: DashboardOverview | undefined;
  health: ConnectionHealthSummary | undefined;
  isFetching: boolean;
}

export default function OverviewCards({ overview, health, isFetching }: Props) {
  if (isFetching) return <OverviewCardsSkeleton />;
  if (!overview) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* DB Connections Card */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-on-surface-variant text-sm">Kết nối DB</span>
          <span className="material-symbols-outlined text-primary">database</span>
        </div>
        <p className="font-headline-lg text-headline-lg text-on-surface">
          {health?.dbTotal || 0}
        </p>
        <div className="flex items-center gap-3 mt-1">
          <span className="flex items-center gap-1 text-xs">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-green-500">{health?.dbConnected || 0}</span>
          </span>
          <span className="flex items-center gap-1 text-xs">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-red-500">{health?.dbDisconnected || 0}</span>
          </span>
        </div>
      </div>

      {/* SSH Servers Card */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-on-surface-variant text-sm">Máy chủ SSH</span>
          <span className="material-symbols-outlined text-primary">dns</span>
        </div>
        <p className="font-headline-lg text-headline-lg text-on-surface">
          {health?.sshTotal || 0}
        </p>
        <div className="flex items-center gap-3 mt-1">
          <span className="flex items-center gap-1 text-xs">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-green-500">{health?.sshConnected || 0}</span>
          </span>
          <span className="flex items-center gap-1 text-xs">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-red-500">{health?.sshDisconnected || 0}</span>
          </span>
        </div>
      </div>

      {/* Backups Card */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-on-surface-variant text-sm">Bản sao lưu</span>
          <span className="material-symbols-outlined text-primary">cloud_upload</span>
        </div>
        <p className="font-headline-lg text-headline-lg text-on-surface">
          {overview.totalBackups}
        </p>
        <p className="text-on-surface-variant text-xs mt-1">Tổng hoàn thành</p>
      </div>

      {/* Storage Card */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-on-surface-variant text-sm">Lưu trữ</span>
          <span className="material-symbols-outlined text-primary">storage</span>
        </div>
        <p className="font-headline-lg text-headline-lg text-on-surface">
          {formatBytes(overview.totalStorageBytes)}
        </p>
        <p className="text-on-surface-variant text-xs mt-1">Đã dùng</p>
      </div>
    </div>
  );
}
