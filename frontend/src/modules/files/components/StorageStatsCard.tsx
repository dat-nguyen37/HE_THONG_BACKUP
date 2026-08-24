import { StorageStats } from "../../../services/filesApi";
import { formatFileSize } from "../../../shared/utils/format";

interface Props {
  stats: StorageStats | undefined;
}

export default function StorageStatsCard({ stats }: Props) {
  if (!stats) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
      <div className="lg:col-span-2 bg-surface-container-low border border-outline-variant rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-on-surface-variant text-xs uppercase tracking-wider font-medium">
            Dung lượng đã dùng
          </span>
        </div>
        <div className="flex items-end gap-3 mb-4">
          <span className="font-headline-lg text-headline-lg text-on-surface">
            {formatFileSize(stats.totalOriginalSize)}
          </span>
          <span className="text-on-surface-variant text-sm mb-1">
            / {stats.capacityGB || 100} GB dung lượng
          </span>
        </div>
        <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-primary rounded-full"
            style={{ width: `${stats.usedPercent || 0}%` }}
          />
        </div>
      </div>
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 flex flex-col items-center justify-center">
        <span className="material-symbols-outlined text-primary text-4xl mb-3">
          folder
        </span>
        <span className="text-on-surface-variant text-xs uppercase tracking-wider font-medium mb-1">
          Tổng số file
        </span>
        <span className="font-headline-lg text-headline-lg text-on-surface">
          {stats.totalBackups}
        </span>
      </div>
    </div>
  );
}
