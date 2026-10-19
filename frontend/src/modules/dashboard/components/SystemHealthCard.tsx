import { Link } from "react-router-dom";
import type { ConnectionHealthSummary, DashboardInsights } from "../../../services/dashboardApi";
import { formatNumber, formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import Card, { CardHeader } from "../../../shared/components/Card";
import Icon from "../../../shared/components/Icon";
import { ErrorState, Skeleton } from "../../../shared/components/States";
import { cn } from "../../../shared/utils/cn";

interface RowProps {
  icon: string;
  label: string;
  to: string;
  total: number;
  ok: number;
  bad: number;
  okLabel: string;
  badLabel: string;
  empty: string;
}

/** Một dòng: icon + tên + thanh tỉ lệ hoạt động/lỗi + số */
function HealthRow({ icon, label, to, total, ok, bad, okLabel, badLabel, empty }: RowProps) {
  const okPct = total > 0 ? (ok / total) * 100 : 0;
  const badPct = total > 0 ? (bad / total) * 100 : 0;
  const tone = total === 0 ? "neutral" : bad > 0 ? "error" : "success";
  return (
    <Link to={to} className="group flex items-center gap-3 rounded-md -mx-2 px-2 py-2 hover:bg-surface-container transition-colors">
      <span
        className={cn(
          "h-9 w-9 rounded-lg flex items-center justify-center shrink-0",
          tone === "success" && "bg-success/10 text-success",
          tone === "error" && "bg-error/10 text-error",
          tone === "neutral" && "bg-surface-container-high text-outline",
        )}
      >
        <Icon name={icon} size={20} />
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-label-lg text-on-surface truncate">{label}</span>
          <span className="text-body-sm text-on-surface-variant tabular-nums shrink-0">{total > 0 ? `${ok}/${total}` : ""}</span>
        </div>
        {total === 0 ? (
          <p className="text-body-sm text-outline">{empty}</p>
        ) : (
          <>
            <div className="flex h-1.5 rounded-full overflow-hidden bg-surface-container-highest mt-1.5 origin-left animate-grow-x">
              <div className="h-full bg-success" style={{ width: `${okPct}%` }} />
              <div className="h-full bg-error" style={{ width: `${badPct}%` }} />
            </div>
            <p className="text-body-sm mt-1">
              <span className="text-success">
                {ok} {okLabel}
              </span>
              {bad > 0 && (
                <span className="text-error">
                  {" "}
                  · {bad} {badLabel}
                </span>
              )}
            </p>
          </>
        )}
      </div>
      <Icon name="chevron_right" size={18} className="text-outline opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
    </Link>
  );
}

interface Props {
  health: ConnectionHealthSummary | undefined;
  sync: DashboardInsights["sync"] | undefined;
  isError?: boolean;
  onRetry?: () => void;
}

/** Tình trạng kết nối CSDL, máy chủ SSH và đồng bộ file */
export default function SystemHealthCard({ health, sync, isError, onRetry }: Props) {
  const syncRuns = sync ? sync.runsCompleted + sync.runsFailed + sync.runsPartial : 0;
  return (
    <Card className="flex flex-col gap-2">
      <CardHeader
        icon="health_and_safety"
        title="Tình trạng hệ thống"
        description={
          health?.lastCheckedAt ? (
            <span title={formatTimestamp(health.lastCheckedAt)}>Kiểm tra {formatRelativeTime(health.lastCheckedAt)}</span>
          ) : health ? (
            "Chưa kiểm tra lần nào"
          ) : undefined
        }
        className="mb-2"
      />
      {isError && !health ? (
        <ErrorState variant="inline" title="Không tải được tình trạng" onRetry={onRetry} />
      ) : !health ? (
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <Skeleton className="h-8 flex-1" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col">
          <HealthRow icon="database" label="Kết nối CSDL" to="/connections" total={health.dbTotal} ok={health.dbConnected} bad={health.dbDisconnected} okLabel="hoạt động" badLabel="mất kết nối" empty="Chưa có kết nối" />
          <HealthRow icon="dns" label="Máy chủ SSH" to="/servers" total={health.sshTotal} ok={health.sshConnected} bad={health.sshDisconnected} okLabel="kết nối được" badLabel="mất kết nối" empty="Chưa có máy chủ" />
          {sync ? (
            <HealthRow
              icon="sync_alt"
              label={`Đồng bộ file · ${formatNumber(sync.jobsActive)}/${formatNumber(sync.jobsTotal)} tác vụ`}
              to="/backups?tab=files"
              total={syncRuns}
              ok={sync.runsCompleted}
              bad={sync.runsFailed + sync.runsPartial}
              okLabel="lần thành công"
              badLabel="lỗi/một phần"
              empty={sync.jobsTotal > 0 ? "Chưa chạy trong khoảng này" : "Chưa có tác vụ đồng bộ"}
            />
          ) : (
            <div className="flex items-center gap-3 py-2">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <Skeleton className="h-8 flex-1" />
            </div>
          )}
          {sync && sync.filesSynced > 0 && (
            <p className="text-body-sm text-outline mt-1 flex items-center gap-1.5">
              <Icon name="description" size={16} />
              {formatNumber(sync.filesSynced)} file đã đồng bộ
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
