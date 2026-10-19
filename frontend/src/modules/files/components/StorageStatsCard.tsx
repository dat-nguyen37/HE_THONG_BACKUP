import { StorageStats } from "../../../services/filesApi";
import Card from "../../../shared/components/Card";
import { ProgressBar, Skeleton } from "../../../shared/components/States";
import { formatFileSize, formatNumber } from "../../../shared/utils/format";

/** Dung lượng MinIO đã dùng so với hạn mức (STORAGE_CAPACITY_GB ở backend) */
export default function StorageStatsCard({ stats }: { stats: StorageStats | undefined }) {
  if (!stats) return <Skeleton className="h-[108px] w-full rounded-lg" />;
  const pct = stats.usedPercent || 0;
  const tone = pct >= 90 ? "error" : pct >= 75 ? "warning" : "primary";

  return (
    <Card className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-5 items-center">
      <div className="flex flex-col gap-3 min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-headline-lg-mobile text-on-surface tabular-nums">{formatFileSize(stats.totalOriginalSize)}</span>
          <span className="text-body-md text-on-surface-variant">
            / {stats.capacityGB} GB đã dùng trên MinIO
          </span>
        </div>
        <ProgressBar value={pct} tone={tone} />
        {pct >= 75 && (
          <p className={tone === "error" ? "text-body-sm text-error" : "text-body-sm text-warning"}>
            Sắp hết dung lượng ({pct}%). Giảm thời gian lưu giữ hoặc tăng hạn mức.
          </p>
        )}
      </div>
      <dl className="flex gap-8 md:pl-6 md:border-l border-outline-variant">
        <div>
          <dt className="text-body-sm text-on-surface-variant">Bản sao lưu</dt>
          <dd className="text-headline-md text-on-surface tabular-nums">{formatNumber(stats.totalBackups)}</dd>
        </div>
        <div>
          <dt className="text-body-sm text-on-surface-variant">Đã dùng</dt>
          <dd className="text-headline-md text-on-surface tabular-nums">{pct}%</dd>
        </div>
      </dl>
    </Card>
  );
}
