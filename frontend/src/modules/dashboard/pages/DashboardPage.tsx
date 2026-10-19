import { Link } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  useDashboardOverview,
  useRecentActivity,
  useStorageByConnection,
  useStorageByTime,
  useHealthSummary,
} from "../hooks/useDashboard";
import OverviewCards, { OverviewCardsSkeleton } from "../components/OverviewCards";
import GettingStarted from "../components/GettingStarted";
import StorageByConnectionChart from "../components/StorageByConnectionChart";
import StorageByTimeChart from "../components/StorageByTimeChart";
import RecentActivityList from "../components/RecentActivityList";
import { ErrorState } from "../../../shared/components/States";
import Icon from "../../../shared/components/Icon";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";

export default function DashboardPage() {
  const overviewQuery = useDashboardOverview();
  const activityQuery = useRecentActivity(6);
  const storageByConnectionQuery = useStorageByConnection();
  const storageByTimeQuery = useStorageByTime(7);
  const healthQuery = useHealthSummary();

  const queries = [overviewQuery, activityQuery, storageByConnectionQuery, storageByTimeQuery, healthQuery];
  const isRefreshing = queries.some((q) => q.isFetching);

  function handleRefresh() {
    queries.forEach((q) => q.refetch());
  }

  const overview = overviewQuery.data;
  const health = healthQuery.data;
  // Chưa có gì để theo dõi (không CSDL, không máy chủ) → màn hướng dẫn
  const isEmpty = !!overview && overview.totalConnections === 0 && (health?.sshTotal ?? 0) === 0;

  let content;
  if (overviewQuery.isError && !overview) {
    content = (
      <ErrorState
        message={overviewQuery.error instanceof Error ? overviewQuery.error.message : undefined}
        onRetry={handleRefresh}
        retrying={isRefreshing}
      />
    );
  } else if (!overview) {
    content = <OverviewCardsSkeleton />;
  } else if (isEmpty) {
    content = <GettingStarted />;
  } else {
    content = (
      <div className="flex flex-col gap-4 sm:gap-6">
        <div className="flex flex-col gap-2">
          <OverviewCards overview={overview} health={health} />
          {health?.lastCheckedAt && (
            <p className="text-body-sm text-outline flex items-center gap-1.5" title={formatTimestamp(health.lastCheckedAt)}>
              <Icon name="schedule" size={16} />
              Kiểm tra kết nối lần cuối {formatRelativeTime(health.lastCheckedAt)}
            </p>
          )}
        </div>

        {overview.totalConnections === 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3">
            <p className="text-body-md text-on-surface-variant">Chưa có kết nối CSDL nào để sao lưu.</p>
            <Link to="/connections" className="text-body-md text-primary hover:underline">
              Thêm kết nối
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <StorageByTimeChart data={storageByTimeQuery.data} />
          <StorageByConnectionChart data={storageByConnectionQuery.data} />
        </div>

        <RecentActivityList activities={activityQuery.data} />
      </div>
    );
  }

  return (
    <DashboardLayout title="Tổng quan" onRefresh={handleRefresh} isRefreshing={isRefreshing}>
      {content}
    </DashboardLayout>
  );
}
