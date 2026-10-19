import { Link } from "react-router-dom";
import type { StorageByConnection } from "../../../services/dashboardApi";
import { formatFileSize, formatNumber } from "../../../shared/utils/format";
import { getDbTypeConfig } from "../../../shared/types";
import Card, { CardHeader } from "../../../shared/components/Card";
import { Donut } from "../../../shared/components/Charts";
import { EmptyState, ErrorState, Skeleton } from "../../../shared/components/States";

interface Props {
  data: StorageByConnection[] | undefined;
  isError?: boolean;
  onRetry?: () => void;
}

const MAX_ROWS = 5;
/** Màu cho từng CSDL trong vòng — xoay vòng theo thứ tự dung lượng */
const PALETTE = [
  "rgb(var(--c-primary-container))",
  "rgb(var(--c-tertiary))",
  "rgb(var(--c-secondary))",
  "rgb(var(--c-warning))",
  "rgb(var(--c-success))",
  "rgb(var(--c-outline))",
];

export default function StorageByConnectionChart({ data, isError, onRetry }: Props) {
  const sorted = [...(data ?? [])].sort((a, b) => b.totalSize - a.totalSize);
  const total = sorted.reduce((s, d) => s + d.totalSize, 0);
  const top = sorted.slice(0, MAX_ROWS);
  const rest = sorted.slice(MAX_ROWS);
  const restSize = rest.reduce((s, d) => s + d.totalSize, 0);

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        icon="pie_chart"
        title="Dung lượng theo CSDL"
        description={data ? `${sorted.length} CSDL · ${formatFileSize(total)}` : undefined}
        actions={
          <Link to="/files" className="text-body-sm text-primary hover:underline">
            Kho lưu trữ
          </Link>
        }
      />
      {isError && !data ? (
        <ErrorState variant="inline" title="Không tải được dung lượng" onRetry={onRetry} />
      ) : !data ? (
        <div className="flex items-center gap-5">
          <Skeleton className="h-[120px] w-[120px] rounded-full shrink-0" />
          <div className="flex-1 flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState compact icon="hard_drive" title="Chưa có dữ liệu lưu trữ" />
      ) : (
        <div className="flex flex-col sm:flex-row lg:flex-col 2xl:flex-row items-center gap-5">
          <Donut
            size={128}
            thickness={16}
            label="Tỉ lệ dung lượng theo CSDL"
            segments={[
              ...top.map((d, i) => ({ key: d.connectionId, label: d.connectionName, value: d.totalSize, color: PALETTE[i] })),
              ...(restSize > 0 ? [{ key: "rest", label: "Khác", value: restSize, color: PALETTE[5] }] : []),
            ]}
          >
            <span className="text-headline-sm text-on-surface tabular-nums">{formatFileSize(total)}</span>
            <span className="text-label-sm text-outline">tổng</span>
          </Donut>
          <ul className="flex-1 w-full flex flex-col gap-2.5 min-w-0">
            {top.map((d, i) => {
              const pct = total > 0 ? (d.totalSize / total) * 100 : 0;
              return (
                <li key={d.connectionId} className="flex items-center gap-2.5 min-w-0 text-body-sm">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: PALETTE[i] }} aria-hidden="true" />
                  <span className="flex-1 min-w-0 truncate text-on-surface" title={`${d.connectionName} (${getDbTypeConfig(d.connectionType).label}) · ${d.backupCount} bản`}>
                    {d.connectionName}
                  </span>
                  <span className="text-on-surface-variant tabular-nums shrink-0">{formatFileSize(d.totalSize)}</span>
                  <span className="text-outline tabular-nums w-10 text-right shrink-0">{Math.round(pct)}%</span>
                </li>
              );
            })}
            {rest.length > 0 && (
              <li className="text-body-sm text-outline pl-5">
                +{formatNumber(rest.length)} CSDL khác · {formatFileSize(restSize)}
              </li>
            )}
          </ul>
        </div>
      )}
    </Card>
  );
}
