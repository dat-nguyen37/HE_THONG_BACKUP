import { StorageStats } from "../../../services/filesApi";
import Card from "../../../shared/components/Card";
import Icon from "../../../shared/components/Icon";
import { ErrorState, ProgressBar, Skeleton } from "../../../shared/components/States";
import { formatFileSize, formatNumber } from "../../../shared/utils/format";
import { Legend } from "../../../shared/components/Charts";

interface Props {
  stats: StorageStats | undefined;
  isError?: boolean;
  onRetry?: () => void;
  retrying?: boolean;
}

/** Dung lượng MinIO đã dùng so với hạn mức (STORAGE_CAPACITY_GB ở backend) */
export default function StorageStatsCard({ stats, isError, onRetry, retrying }: Props) {
  if (isError && !stats) {
    return (
      <Card>
        <ErrorState variant="inline" title="Không lấy được dung lượng kho lưu trữ" message="Danh sách bản sao lưu bên dưới vẫn dùng được." onRetry={onRetry} retrying={retrying} />
      </Card>
    );
  }

  if (!stats) {
    return (
      <Card className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-5 items-center" aria-busy="true">
        <div className="flex items-center gap-4 min-w-0">
          <Skeleton className="h-12 w-12 rounded-lg shrink-0" />
          <div className="flex-1 flex flex-col gap-2.5">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-1.5 w-full rounded-full" />
            <p className="text-body-sm text-outline">Đang đo dung lượng trên MinIO…</p>
          </div>
        </div>
        <div className="flex gap-8 md:pl-6 md:border-l border-outline-variant">
          <Skeleton className="h-11 w-20" />
          <Skeleton className="h-11 w-16" />
        </div>
      </Card>
    );
  }

  const pct = stats.usedPercent || 0;
  const tone = pct >= 90 ? "error" : pct >= 75 ? "warning" : "primary";
  const offline = stats.minioAvailable === false;

  return (
    <Card className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-5 items-center">
      <div className="flex items-center gap-4 min-w-0">
        <span className={offline ? "h-12 w-12 rounded-lg bg-warning/10 text-warning flex items-center justify-center shrink-0" : "h-12 w-12 rounded-lg bg-tertiary/10 text-tertiary flex items-center justify-center shrink-0"}>
          <Icon name={offline ? "cloud_off" : "cloud_done"} size={26} filled />
        </span>
        <div className="flex-1 flex flex-col gap-2.5 min-w-0">
          {offline ? (
            <>
              <p className="text-headline-sm text-on-surface">MinIO không phản hồi</p>
              <p className="text-body-sm text-on-surface-variant">
                Không đo được dung lượng; tải về, sao lưu và khôi phục sẽ lỗi cho tới khi MinIO chạy lại. Kiểm tra dịch vụ MinIO (Docker) rồi bấm tải lại.
              </p>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-headline-lg-mobile text-on-surface tabular-nums">{formatFileSize(stats.totalOriginalSize)}</span>
                <span className="text-body-md text-on-surface-variant">/ {stats.capacityGB} GB đã dùng trên MinIO</span>
              </div>
              <ProgressBar value={pct} tone={tone} />
              {pct >= 75 && (
                <p className={tone === "error" ? "text-body-sm text-error" : "text-body-sm text-warning"}>
                  Sắp hết dung lượng ({pct}%). Giảm thời gian lưu giữ hoặc tăng hạn mức.
                </p>
              )}
            </>
          )}
        </div>
      </div>
      <dl className="flex gap-8 md:pl-6 md:border-l border-outline-variant">
        <div>
          <dt className="text-body-sm text-on-surface-variant">Bản sao lưu</dt>
          <dd className="text-headline-md text-on-surface tabular-nums">{formatNumber(stats.totalBackups)}</dd>
        </div>
        <div>
          <dt className="text-body-sm text-on-surface-variant">Đã dùng</dt>
          <dd className="text-headline-md text-on-surface tabular-nums">{offline ? "—" : `${pct}%`}</dd>
        </div>
      </dl>
      <ConnectionShare byConnection={stats.byConnection} />
    </Card>
  );
}

const SHARE_COLORS = [
  "rgb(var(--c-primary-container))",
  "rgb(var(--c-tertiary))",
  "rgb(var(--c-secondary))",
  "rgb(var(--c-warning))",
];
const SHARE_REST_COLOR = "rgb(var(--c-outline))";

/** Thanh phân bổ dung lượng bản sao lưu theo CSDL (4 CSDL lớn nhất + "Khác") */
function ConnectionShare({ byConnection }: { byConnection: StorageStats["byConnection"] }) {
  const items = byConnection
    .map((c) => ({ name: c.connectionName, size: c.totalCompressedSize || c.totalOriginalSize }))
    .filter((c) => c.size > 0)
    .sort((a, b) => b.size - a.size);
  if (items.length < 2) return null;
  const total = items.reduce((s, c) => s + c.size, 0);
  const top = items.slice(0, SHARE_COLORS.length).map((c, i) => ({ ...c, color: SHARE_COLORS[i] }));
  const restSize = items.slice(SHARE_COLORS.length).reduce((s, c) => s + c.size, 0);
  const segments = restSize > 0 ? [...top, { name: "Khác", size: restSize, color: SHARE_REST_COLOR }] : top;

  return (
    <div className="md:col-span-2 flex flex-col gap-2.5 pt-4 border-t border-outline-variant">
      <p className="text-body-sm text-on-surface-variant">Phân bổ theo CSDL · {formatFileSize(total)}</p>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high" role="img" aria-label="Phân bổ dung lượng theo CSDL">
        {segments.map((s) => (
          <span
            key={s.name}
            className="h-full origin-left animate-grow-x first:rounded-l-full last:rounded-r-full [&:not(:last-child)]:mr-0.5"
            style={{ width: `${(s.size / total) * 100}%`, backgroundColor: s.color }}
            title={`${s.name}: ${formatFileSize(s.size)}`}
          />
        ))}
      </div>
      <Legend items={segments.map((s) => ({ label: s.name, color: s.color, value: `${Math.round((s.size / total) * 100)}%` }))} />
    </div>
  );
}
