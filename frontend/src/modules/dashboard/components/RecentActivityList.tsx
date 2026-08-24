import { Link } from "react-router-dom";
import { RecentActivity } from "../../../shared/types";
import { formatRelativeTime } from "../../../shared/utils/format";
import { getActivityIcon } from "../constants";
import SectionSkeleton from "./SectionSkeleton";

interface Props {
  activities: RecentActivity[];
  isFetching: boolean;
}

export default function RecentActivityList({ activities, isFetching }: Props) {
  if (isFetching) return <SectionSkeleton />;

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">
          Hoạt động gần đây
        </h3>
        <Link
          to="/backups"
          className="text-primary text-sm hover:underline"
        >
          Xem tất cả nhật ký
        </Link>
      </div>
      {activities.length === 0 ? (
        <p className="text-on-surface-variant text-sm text-center py-4">
          Chưa có hoạt động nào
        </p>
      ) : (
        <div className="space-y-3">
          {activities.map((activity) => {
            const iconInfo = getActivityIcon(activity.type, activity.status);
            return (
              <div
                key={activity.id}
                className="flex items-center gap-3 p-3 bg-surface-container-lowest rounded-lg border border-outline-variant"
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconInfo.bg}`}
                >
                  <span
                    className={`material-symbols-outlined ${iconInfo.color}`}
                  >
                    {iconInfo.icon}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-on-surface text-sm font-medium capitalize">
                    {activity.type === "backup" ? "Sao lưu" : "Khôi phục"}{" "}
                    {activity.status === "completed"
                      ? "thành công"
                      : activity.status === "failed"
                        ? "thất bại"
                        : activity.status}
                  </p>
                  <p className="text-on-surface-variant text-xs">
                    {activity.connectionName}
                    {activity.errorMessage && (
                      <span className="text-error ml-1">
                        • {activity.errorMessage}
                      </span>
                    )}
                  </p>
                </div>
                <span className="text-on-surface-variant text-xs">
                  {formatRelativeTime(activity.startedAt)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
