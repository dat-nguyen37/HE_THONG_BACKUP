import { Link } from "react-router-dom";
import type { StorageByConnection } from "../../../services/dashboardApi";
import { formatFileSize } from "../../../shared/utils/format";
import { getDbTypeConfig } from "../../../shared/types";
import Card, { CardHeader } from "../../../shared/components/Card";
import { EmptyState, Skeleton } from "../../../shared/components/States";

interface Props {
  data: StorageByConnection[] | undefined;
}

const MAX_ROWS = 6;

export default function StorageByConnectionChart({ data }: Props) {
  const sorted = [...(data ?? [])].sort((a, b) => b.totalSize - a.totalSize);
  const total = sorted.reduce((s, d) => s + d.totalSize, 0);
  const max = Math.max(...sorted.map((d) => d.totalSize), 1);

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        title="Dung lượng theo CSDL"
        description={data ? `Tổng ${formatFileSize(total)}` : undefined}
        actions={
          sorted.length > MAX_ROWS ? (
            <Link to="/files" className="text-body-sm text-primary hover:underline">
              Xem tất cả
            </Link>
          ) : undefined
        }
      />
      {!data ? (
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState compact icon="hard_drive" title="Chưa có dữ liệu lưu trữ" />
      ) : (
        <ul className="flex flex-col gap-3.5">
          {sorted.slice(0, MAX_ROWS).map((d) => {
            const cfg = getDbTypeConfig(d.connectionType);
            return (
              <li key={d.connectionId} className="flex flex-col gap-1.5 min-w-0">
                <div className="flex items-center justify-between gap-3 text-body-md">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="h-2 w-2 rounded-sm shrink-0" style={{ backgroundColor: cfg.color }} aria-hidden="true" />
                    <span className="text-on-surface truncate" title={`${d.connectionName} (${cfg.label})`}>
                      {d.connectionName}
                    </span>
                  </span>
                  <span className="text-on-surface tabular-nums shrink-0">
                    {formatFileSize(d.totalSize)}
                    <span className="text-on-surface-variant text-body-sm ml-2">{d.backupCount} bản</span>
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                  <div className="h-full rounded-full bg-primary-container" style={{ width: `${Math.max((d.totalSize / max) * 100, 1)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
