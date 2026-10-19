import { Link, useNavigate } from "react-router-dom";
import type { RecentActivity } from "../../../services/dashboardApi";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import Card, { CardHeader } from "../../../shared/components/Card";
import StatusBadge from "../../../shared/components/StatusBadge";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import Icon from "../../../shared/components/Icon";
import { getStatusMeta } from "../../../shared/constants/status";
import { EmptyState, ErrorState, SkeletonRows } from "../../../shared/components/States";
import { cn } from "../../../shared/utils/cn";

interface Props {
  activities: RecentActivity[] | undefined;
  isError?: boolean;
  onRetry?: () => void;
}

const TILE: Record<string, string> = {
  success: "bg-success/10 text-success",
  error: "bg-error/10 text-error",
  running: "bg-primary/10 text-primary",
  pending: "bg-primary/10 text-primary",
  warning: "bg-warning/10 text-warning",
  neutral: "bg-surface-container-high text-on-surface-variant",
};

export default function RecentActivityList({ activities, isError, onRetry }: Props) {
  const navigate = useNavigate();

  return (
    <Card flush className="overflow-hidden flex flex-col">
      <CardHeader
        className="px-5 pt-5 pb-3"
        icon="history"
        title="Hoạt động gần đây"
        actions={
          <Link to="/backups" className="text-body-sm text-primary hover:underline">
            Lịch sử sao lưu
          </Link>
        }
      />
      {isError && !activities ? (
        <div className="px-5 pb-5">
          <ErrorState variant="inline" title="Không tải được hoạt động" onRetry={onRetry} />
        </div>
      ) : !activities ? (
        <SkeletonRows rows={5} className="border-t border-outline-variant" />
      ) : activities.length === 0 ? (
        <EmptyState compact icon="history" title="Chưa có hoạt động nào" />
      ) : (
        <ul className="border-t border-outline-variant stagger">
          {activities.map((a) => {
            const to = a.type === "backup" ? `/backups/${a.id}` : `/restores/${a.id}`;
            const time = a.startedAt ?? a.completedAt;
            const tone = getStatusMeta(a.status).tone;
            return (
              <li key={`${a.type}-${a.id}`} className="border-b border-outline-variant last:border-b-0">
                <button
                  type="button"
                  onClick={() => navigate(to)}
                  className="group w-full text-left flex items-center gap-3 px-5 py-3 hover:bg-surface-container transition-colors duration-150"
                >
                  <span className={cn("h-9 w-9 rounded-lg flex items-center justify-center shrink-0", TILE[tone])}>
                    <Icon name={a.type === "backup" ? "backup" : "settings_backup_restore"} size={18} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-body-md text-on-surface truncate">
                      {a.type === "backup" ? "Sao lưu" : "Khôi phục"} <span className="font-semibold">{a.connectionName}</span>
                    </p>
                    <div className="flex items-center gap-2 min-w-0">
                      {a.type === "backup" ? (
                        <DbTypeTag type={a.connectionType} />
                      ) : (
                        <span className="text-body-sm text-on-surface-variant truncate">→ {a.connectionType}</span>
                      )}
                      {a.errorMessage && (
                        <span className="text-body-sm text-error truncate" title={a.errorMessage}>
                          · {a.errorMessage}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusBadge status={a.status} />
                    <span className="text-body-sm text-outline" title={formatTimestamp(time)}>
                      {formatRelativeTime(time)}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
