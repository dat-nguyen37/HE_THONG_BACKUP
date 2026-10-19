import type { DashboardInsights } from "../../../services/dashboardApi";
import { formatDuration, formatNumber } from "../../../shared/utils/format";
import Card, { CardHeader } from "../../../shared/components/Card";
import { Donut } from "../../../shared/components/Charts";
import { ErrorState, Skeleton } from "../../../shared/components/States";

const SEGMENTS = [
  { key: "completed", label: "Thành công", color: "rgb(var(--c-success))" },
  { key: "failed", label: "Thất bại", color: "rgb(var(--c-error))" },
  { key: "cancelled", label: "Đã huỷ", color: "rgb(var(--c-outline))" },
  { key: "running", label: "Đang chạy", color: "rgb(var(--c-primary-container))" },
] as const;

interface Props {
  insights: DashboardInsights | undefined;
  isError?: boolean;
  onRetry?: () => void;
}

/** Kết quả sao lưu trong khoảng ngày: vòng tỉ lệ + số theo trạng thái + thời gian trung bình + khôi phục */
export default function BackupOutcomeCard({ insights, isError, onRetry }: Props) {
  const b = insights?.backups;
  const total = b ? b.completed + b.failed + b.cancelled + b.running : 0;

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader icon="donut_large" title="Kết quả sao lưu" description={insights ? `${insights.days} ngày gần nhất` : undefined} />

      {isError && !insights ? (
        <ErrorState variant="inline" title="Không tải được số liệu" onRetry={onRetry} />
      ) : !b || !insights ? (
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-[148px] w-[148px] rounded-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : (
        <>
          <div className="flex justify-center">
            <Donut
              label={`Tỉ lệ thành công ${b.successRate ?? 0}%`}
              segments={SEGMENTS.map((s) => ({ key: s.key, label: s.label, color: s.color, value: b[s.key] }))}
            >
              <span className="text-headline-lg text-on-surface tabular-nums font-semibold leading-none">
                {b.successRate === null ? "—" : `${Math.round(b.successRate)}%`}
              </span>
              <span className="text-label-md text-on-surface-variant mt-1">thành công</span>
            </Donut>
          </div>

          <ul className="grid grid-cols-2 gap-2">
            {SEGMENTS.filter((s) => s.key !== "running" || b.running > 0).map((s) => (
              <li key={s.key} className="flex items-center gap-2 rounded-md bg-surface-container px-3 py-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} aria-hidden="true" />
                <span className="text-body-sm text-on-surface-variant truncate flex-1">{s.label}</span>
                <span className="text-label-lg text-on-surface tabular-nums">{formatNumber(b[s.key])}</span>
              </li>
            ))}
          </ul>

          <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-outline-variant mt-auto">
            <div>
              <dt className="text-label-md text-on-surface-variant">Thời gian TB</dt>
              <dd className="text-headline-sm text-on-surface tabular-nums">{formatDuration(b.avgDurationMs)}</dd>
            </div>
            <div>
              <dt className="text-label-md text-on-surface-variant">Khôi phục</dt>
              <dd className="text-headline-sm text-on-surface tabular-nums">
                {formatNumber(insights.restores.total)}
                {insights.restores.failed > 0 && <span className="text-body-sm text-error font-normal"> · {insights.restores.failed} lỗi</span>}
              </dd>
            </div>
          </dl>
          {total === 0 && <p className="text-body-sm text-outline text-center -mt-2">Chưa có lần chạy nào trong khoảng này.</p>}
        </>
      )}
    </Card>
  );
}
