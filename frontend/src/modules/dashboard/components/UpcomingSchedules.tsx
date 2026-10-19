import { Link } from "react-router-dom";
import type { DashboardInsights } from "../../../services/dashboardApi";
import { formatNextRun, formatTimestamp, formatTime } from "../../../shared/utils/format";
import Card, { CardHeader } from "../../../shared/components/Card";
import Icon from "../../../shared/components/Icon";
import { Badge } from "../../../shared/components/StatusBadge";
import { EmptyState, ErrorState, Skeleton } from "../../../shared/components/States";

interface Props {
  schedules: DashboardInsights["schedules"] | undefined;
  isError?: boolean;
  onRetry?: () => void;
}

/** Lịch sắp chạy (5 lịch gần nhất) + số lịch đang lỗi liên tiếp */
export default function UpcomingSchedules({ schedules, isError, onRetry }: Props) {
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        icon="event_upcoming"
        title="Lịch sắp chạy"
        description={schedules ? `${schedules.active}/${schedules.total} lịch đang bật` : undefined}
        actions={
          <Link to="/backups?tab=schedules" className="text-body-sm text-primary hover:underline">
            Tất cả
          </Link>
        }
      />
      {isError && !schedules ? (
        <ErrorState variant="inline" title="Không tải được lịch" onRetry={onRetry} />
      ) : !schedules ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      ) : (
        <>
          {schedules.failing > 0 && (
            <Link
              to="/backups?tab=schedules"
              className="flex items-center gap-2 rounded-md bg-error/10 text-error px-3 py-2 text-body-sm hover:bg-error/15 transition-colors"
            >
              <Icon name="error" size={18} filled />
              <span className="flex-1">{schedules.failing} lịch đang lỗi ở lần chạy gần nhất</span>
              <Icon name="chevron_right" size={18} />
            </Link>
          )}
          {schedules.upcoming.length === 0 ? (
            <EmptyState
              compact
              icon="event_available"
              title="Chưa có lịch nào sắp chạy"
              description={schedules.total === 0 ? "Đặt lịch để sao lưu tự động." : "Các lịch đang tắt."}
            />
          ) : (
            <ol className="relative flex flex-col gap-1 before:absolute before:left-[19px] before:top-3 before:bottom-3 before:w-px before:bg-outline-variant">
              {schedules.upcoming.map((s, i) => (
                <li key={s.id} className="relative flex items-center gap-3 rounded-md px-1 py-1.5">
                  <span
                    className={
                      "relative z-[1] h-[30px] w-[30px] mx-1 rounded-full flex items-center justify-center shrink-0 ring-4 ring-surface-container-low " +
                      (i === 0 ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high text-on-surface-variant")
                    }
                  >
                    <Icon name={s.type === "file" ? "sync_alt" : "database"} size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-body-md text-on-surface truncate">{s.name}</p>
                    <p className="text-body-sm text-outline" title={formatTimestamp(s.nextRunAt)}>
                      {formatTime(s.nextRunAt)} · {s.type === "file" ? "Đồng bộ file" : "Sao lưu CSDL"}
                    </p>
                  </div>
                  <Badge tone={i === 0 ? "running" : "neutral"} icon="schedule">
                    {formatNextRun(s.nextRunAt)}
                  </Badge>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Card>
  );
}
