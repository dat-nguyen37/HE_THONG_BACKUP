import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  useDashboardOverview,
  useRecentActivity,
  useStorageByConnection,
  useStorageByTime,
  useHealthSummary,
} from "../hooks/useDashboard";
import OverviewCardsSkeleton from "../components/OverviewCardsSkeleton";
import EmptyState from "../components/EmptyState";
import OverviewCards from "../components/OverviewCards";
import HealthCheckInfo from "../components/HealthCheckInfo";
import StorageByConnectionChart from "../components/StorageByConnectionChart";
import StorageByTimeChart from "../components/StorageByTimeChart";
import RecentActivityList from "../components/RecentActivityList";

export default function DashboardPage() {
  const overviewQuery = useDashboardOverview();
  const activityQuery = useRecentActivity(5);
  const storageByConnectionQuery = useStorageByConnection();
  const storageByTimeQuery = useStorageByTime(7);
  const healthQuery = useHealthSummary();

  const isRefreshing = overviewQuery.isFetching || activityQuery.isFetching;

  function handleRefresh() {
    overviewQuery.refetch();
    activityQuery.refetch();
    storageByConnectionQuery.refetch();
    storageByTimeQuery.refetch();
    healthQuery.refetch();
  }

  // Chỉ show skeleton khi CHƯA có data (chưa fetch lần đầu)
  const hasData = overviewQuery.data && overviewQuery.data.totalConnections > 0;
  const showSkeleton = overviewQuery.isPending;

  return (
    <DashboardLayout title="Tổng quan" onRefresh={handleRefresh} isRefreshing={isRefreshing}>
      {showSkeleton ? (
        /* Initial Loading - chưa có data */
        <div className="space-y-6">
          <OverviewCardsSkeleton />
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-surface-container-highest rounded w-1/3" />
              <div className="space-y-2">
                <div className="h-3 bg-surface-container-highest rounded w-full" />
                <div className="h-3 bg-surface-container-highest rounded w-2/3" />
              </div>
            </div>
          </div>
        </div>
      ) : !hasData ? (
        <EmptyState />
      ) : (
        /* Dashboard with Data */
        <div className="space-y-6">
          <OverviewCards
            overview={overviewQuery.data}
            health={healthQuery.data}
            isFetching={overviewQuery.isFetching}
          />

          <HealthCheckInfo
            health={healthQuery.data}
            isFetching={healthQuery.isFetching}
          />

          <StorageByConnectionChart
            data={storageByConnectionQuery.data ?? []}
            isFetching={storageByConnectionQuery.isFetching}
          />

          <StorageByTimeChart
            data={storageByTimeQuery.data ?? []}
            isFetching={storageByTimeQuery.isFetching}
          />

          <RecentActivityList
            activities={activityQuery.data ?? []}
            isFetching={activityQuery.isFetching}
          />
        </div>
      )}
    </DashboardLayout>
  );
}
