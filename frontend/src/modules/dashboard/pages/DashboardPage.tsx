import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { useAuth } from "../../../contexts/AuthContext";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import {
  useDashboardOverview,
  useDashboardInsights,
  useRecentActivity,
  useStorageByConnection,
  useHealthSummary,
} from "../hooks/useDashboard";
import KpiCards from "../components/KpiCards";
import GettingStarted from "../components/GettingStarted";
import BackupTrendChart, { RangeKey } from "../components/BackupTrendChart";
import BackupOutcomeCard from "../components/BackupOutcomeCard";
import StorageByConnectionChart from "../components/StorageByConnectionChart";
import UpcomingSchedules from "../components/UpcomingSchedules";
import SystemHealthCard from "../components/SystemHealthCard";
import QuickActions from "../components/QuickActions";
import RecentActivityList from "../components/RecentActivityList";

const RANGE_KEY = "infrahub-dashboard-range";

function readRange(): RangeKey {
  try {
    const v = localStorage.getItem(RANGE_KEY);
    if (v === "7" || v === "14" || v === "30") return v;
  } catch {
    // storage bị chặn
  }
  return "14";
}

/**
 * Tổng quan. Mỗi khối có query, skeleton và lỗi riêng — khối nào xong trước hiện trước,
 * không chờ cả trang.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const canWrite = useCanWrite();
  const [range, setRangeState] = useState<RangeKey>(readRange);

  const overviewQuery = useDashboardOverview();
  const insightsQuery = useDashboardInsights(Number(range));
  const activityQuery = useRecentActivity(6);
  const storageQuery = useStorageByConnection();
  const healthQuery = useHealthSummary();

  const queries = [overviewQuery, insightsQuery, activityQuery, storageQuery, healthQuery];
  const isRefreshing = queries.some((q) => q.isFetching);

  function handleRefresh() {
    queries.forEach((q) => q.refetch());
  }

  function setRange(r: RangeKey) {
    setRangeState(r);
    try {
      localStorage.setItem(RANGE_KEY, r);
    } catch {
      // bỏ qua
    }
  }

  const overview = overviewQuery.data;
  const health = healthQuery.data;
  const insights = insightsQuery.data;
  // Chưa có gì để theo dõi (không CSDL, không máy chủ) → màn hướng dẫn
  const isEmpty = !!overview && !!health && overview.totalConnections === 0 && health.sshTotal === 0;

  const today = new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <DashboardLayout
      title="Tổng quan"
      subtitle={user ? `Xin chào, ${user.username} · ${today}` : today}
      onRefresh={handleRefresh}
      isRefreshing={isRefreshing}
    >
      {isEmpty ? (
        <GettingStarted />
      ) : (
        <div className="flex flex-col gap-4 sm:gap-6">
          <KpiCards overview={overview} insights={insights} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 stagger [&>*]:h-full">
            <div className="lg:col-span-2 min-w-0 [&>*]:h-full">
              <BackupTrendChart
                data={insights?.trend}
                range={range}
                onRangeChange={setRange}
                isError={insightsQuery.isError}
                onRetry={() => insightsQuery.refetch()}
                isFetching={insightsQuery.isPlaceholderData}
              />
            </div>
            <BackupOutcomeCard insights={insights} isError={insightsQuery.isError} onRetry={() => insightsQuery.refetch()} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 stagger [&>*]:h-full">
            <SystemHealthCard health={health} sync={insights?.sync} isError={healthQuery.isError} onRetry={() => healthQuery.refetch()} />
            <UpcomingSchedules schedules={insights?.schedules} isError={insightsQuery.isError} onRetry={() => insightsQuery.refetch()} />
            <div className="md:col-span-2 lg:col-span-1 min-w-0 [&>*]:h-full">
              <StorageByConnectionChart data={storageQuery.data} isError={storageQuery.isError} onRetry={() => storageQuery.refetch()} />
            </div>
          </div>

          <div className={canWrite ? "grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 [&>*]:h-full" : undefined}>
            <div className="lg:col-span-2 min-w-0 [&>*]:h-full">
              <RecentActivityList activities={activityQuery.data} isError={activityQuery.isError} onRetry={() => activityQuery.refetch()} />
            </div>
            {canWrite && <QuickActions />}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
