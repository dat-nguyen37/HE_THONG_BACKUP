import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  useConnections,
  useBackups,
  useSchedules,
  useCreateBackup,
} from "../hooks/useBackups";
import BackupQuickTab from "../components/BackupQuickTab";
import ScheduleTab from "../components/ScheduleTab";
import BackupsTable from "../components/BackupsTable";
import BackupListSkeleton from "../components/BackupListSkeleton";

type TabType = "backup" | "schedule";

export default function BackupsListPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>("backup");
  const [backupPage, setBackupPage] = useState(1);
  const schedulePage = 1;
  const limit = 10;
  const schedulePageSize = 3;

  const connectionsQuery = useConnections();
  const backupsQuery = useBackups(backupPage, limit);
  const schedulesQuery = useSchedules(schedulePage, schedulePageSize);
  const createBackupMutation = useCreateBackup();

  const isRefreshing = connectionsQuery.isFetching || backupsQuery.isFetching;

  function handleRefresh() {
    connectionsQuery.refetch();
    backupsQuery.refetch();
    schedulesQuery.refetch();
  }

  const connections = connectionsQuery.data ?? [];
  const backups = backupsQuery.data ?? [];
  const hasMore = backups.length === limit;
  const [selectedConnectionId, setSelectedConnectionId] = useState<string>("");

  const selectedConnection =
    connections.find((c) => c.id === selectedConnectionId) || connections[0] || null;
  const activeScheduleCount =
    schedulesQuery.data?.items?.filter((s) => s.isActive).length ?? 0;

  const showSkeleton = connectionsQuery.isPending;

  function handleStartBackup() {
    if (!selectedConnection) return;
    createBackupMutation.mutate(selectedConnection.id, {
      onSuccess: (res) => navigate(`/backups/${res.id}`),
    });
  }

  if (showSkeleton) {
    return (
      <DashboardLayout title="Sao lưu" onRefresh={handleRefresh} isRefreshing={isRefreshing}>
        <BackupListSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Sao lưu" onRefresh={handleRefresh} isRefreshing={isRefreshing}>
      <div className="w-full min-h-[calc(100vh-6rem)] space-y-6 px-2 sm:px-4 lg:px-6">
        {/* Tab Switcher */}
        <div className="flex flex-col gap-2">
          <p className="text-on-surface-variant text-sm max-w-3xl">
            Chạy sao lưu ngay hoặc lên lịch tự động tại một nơi.
          </p>
          <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-1 w-fit">
            <button
              onClick={() => setActiveTab("backup")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === "backup" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"}`}
            >
              Sao lưu ngay
            </button>
            <button
              onClick={() => setActiveTab("schedule")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === "schedule" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"}`}
            >
              Lịch chạy
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === "backup" ? (
          <BackupQuickTab
            connections={connections}
            selectedConnection={selectedConnection}
            onSelectConnection={(conn) => setSelectedConnectionId(conn.id)}
            onStartBackup={handleStartBackup}
            isStarting={createBackupMutation.isPending}
            schedulesCount={activeScheduleCount}
          />
        ) : (
          <ScheduleTab
            connections={connections}
            scheduleData={schedulesQuery.data}
            isScheduleFetching={schedulesQuery.isFetching}
            onCreated={() => {
              schedulesQuery.refetch();
              setActiveTab("schedule");
            }}
          />
        )}

        {/* Backups Table */}
        <BackupsTable
          backups={backups}
          page={backupPage}
          limit={limit}
          hasMore={hasMore}
          onPageChange={setBackupPage}
        />
      </div>
    </DashboardLayout>
  );
}
