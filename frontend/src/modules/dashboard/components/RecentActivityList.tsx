import { useNavigate } from "react-router-dom";
import type { RecentActivity } from "../../../services/dashboardApi";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import Card, { CardHeader } from "../../../shared/components/Card";
import StatusBadge from "../../../shared/components/StatusBadge";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import Icon from "../../../shared/components/Icon";
import { EmptyState, SkeletonRows } from "../../../shared/components/States";
import { Link } from "react-router-dom";

interface Props {
  activities: RecentActivity[] | undefined;
}

export default function RecentActivityList({ activities }: Props) {
  const navigate = useNavigate();

  return (
    <Card flush className="overflow-hidden">
      <CardHeader
        className="px-5 pt-4 pb-3"
        title="Hoạt động gần đây"
        actions={
          <Link to="/backups" className="text-body-sm text-primary hover:underline">
            Lịch sử sao lưu
          </Link>
        }
      />
      {!activities ? (
        <SkeletonRows rows={5} />
      ) : activities.length === 0 ? (
        <EmptyState compact icon="history" title="Chưa có hoạt động nào" />
      ) : (
        <ul className="border-t border-outline-variant">
          {activities.map((a) => {
            const to = a.type === "backup" ? `/backups/${a.id}` : `/restores/${a.id}`;
            const time = a.startedAt ?? a.completedAt;
            return (
              <li key={`${a.type}-${a.id}`} className="border-b border-outline-variant last:border-b-0">
                <button
                  type="button"
                  onClick={() => navigate(to)}
                  className="w-full text-left flex items-center gap-3 px-5 py-3 hover:bg-surface-container transition-colors duration-150"
                >
                  <Icon
                    name={a.type === "backup" ? "backup" : "settings_backup_restore"}
                    size={20}
                    className="text-on-surface-variant shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-body-md text-on-surface truncate">
                      {a.type === "backup" ? "Sao lưu" : "Khôi phục"} <span className="font-medium">{a.connectionName}</span>
                    </p>
                    <div className="flex items-center gap-2 min-w-0">
                      <DbTypeTag type={a.connectionType} />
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
