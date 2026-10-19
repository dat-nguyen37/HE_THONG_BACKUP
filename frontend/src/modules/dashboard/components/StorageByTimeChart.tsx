import type { StorageByTime } from "../../../services/dashboardApi";
import { formatDate, formatFileSize, formatWeekdayShort } from "../../../shared/utils/format";
import Card, { CardHeader } from "../../../shared/components/Card";
import { EmptyState, Skeleton } from "../../../shared/components/States";

interface Props {
  data: StorageByTime[] | undefined;
}

/** Cột theo ngày, tỉ lệ tuyến tính với ngày lớn nhất (không bóp méo bằng căn bậc hai) */
export default function StorageByTimeChart({ data }: Props) {
  const total = data?.reduce((s, d) => s + d.totalSize, 0) ?? 0;
  const count = data?.reduce((s, d) => s + d.backupCount, 0) ?? 0;
  const max = Math.max(...(data ?? []).map((d) => d.totalSize), 1);

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        title="Sao lưu 7 ngày qua"
        description={data ? `${count} bản · ${formatFileSize(total)}` : undefined}
      />
      {!data ? (
        <Skeleton className="h-44 w-full" />
      ) : count === 0 ? (
        <EmptyState compact icon="bar_chart" title="Chưa có bản sao lưu nào trong 7 ngày" />
      ) : (
        <div className="flex items-stretch gap-2 h-44" role="list">
          {data.map((d) => {
            const pct = d.totalSize > 0 ? Math.max((d.totalSize / max) * 100, 3) : 0;
            return (
              <div
                key={d.date}
                role="listitem"
                className="flex-1 min-w-0 flex flex-col items-center gap-1.5"
                title={`${formatDate(d.date)}: ${d.backupCount} bản · ${formatFileSize(d.totalSize)}`}
              >
                <span className="text-label-sm text-on-surface-variant tabular-nums h-3.5">{d.backupCount > 0 ? d.backupCount : ""}</span>
                <div className="w-full max-w-[44px] flex-1 flex items-end border-b border-outline-variant">
                  <div
                    className="w-full rounded-t-sm bg-primary-container hover:bg-primary transition-colors duration-150"
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-label-md text-on-surface-variant">{formatWeekdayShort(d.date)}</span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
