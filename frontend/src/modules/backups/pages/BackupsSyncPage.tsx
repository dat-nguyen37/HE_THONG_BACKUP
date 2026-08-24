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
import SourcesTab from "../../filesync/components/SourcesTab";
import DestinationsTab from "../../filesync/components/DestinationsTab";
import JobsTab from "../../filesync/components/JobsTab";

type MainTab = "sao-luu" | "dong-bo" | "lich";
type SubTab = "sources" | "destinations" | "jobs";

const MAIN_TABS: { key: MainTab; label: string; icon: string }[] = [
  { key: "sao-luu", label: "Sao lưu", icon: "cloud_upload" },
  { key: "dong-bo", label: "Đồng bộ file", icon: "sync" },
  { key: "lich", label: "Lịch chạy", icon: "schedule" },
];

export default function BackupsSyncPage() {
  const navigate = useNavigate();
  const [mainTab, setMainTab] = useState<MainTab>("sao-luu");
  const [subTab, setSubTab] = useState<SubTab>("destinations");

  // Backup state
  const [backupPage, setBackupPage] = useState(1);
  const [schedulePage, setSchedulePage] = useState(1);
  const limit = 10;
  const schedulePageSize = 3;

  const connectionsQuery = useConnections();
  const backupsQuery = useBackups(backupPage, limit);
  const schedulesQuery = useSchedules(schedulePage, schedulePageSize);
  const createBackupMutation = useCreateBackup();

  const connections = connectionsQuery.data ?? [];
  const backups = backupsQuery.data ?? [];
  const hasMore = backups.length === limit;
  const [selectedConnectionId, setSelectedConnectionId] = useState<string>("");

  const selectedConnection =
    connections.find((c) => c.id === selectedConnectionId) ||
    connections[0] ||
    null;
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
      <DashboardLayout title="Sao lưu & Đồng bộ">
        <BackupListSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Sao lưu & Đồng bộ">
      <div className="space-y-6">
        {/* Main Tabs */}
        <div className="border-b border-outline-variant">
          <nav className="flex gap-1 -mb-px">
            {MAIN_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setMainTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  mainTab === tab.key
                    ? "border-primary text-primary"
                    : "border-transparent text-on-surface-variant hover:text-on-surface hover:border-outline-variant"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab: Sao lưu */}
        {mainTab === "sao-luu" && (
          <div className="space-y-6">
            <BackupQuickTab
              connections={connections}
              selectedConnection={selectedConnection}
              onSelectConnection={(conn) => setSelectedConnectionId(conn.id)}
              onStartBackup={handleStartBackup}
              isStarting={createBackupMutation.isPending}
              schedulesCount={activeScheduleCount}
            />
            <BackupsTable
              backups={backups}
              page={backupPage}
              limit={limit}
              hasMore={hasMore}
              onPageChange={setBackupPage}
            />
          </div>
        )}

        {/* Tab: Đồng bộ file */}
        {mainTab === "dong-bo" && (
          <div className="space-y-6">
            {/* Sub tabs for FileSync */}
            <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-1">
              <button
                onClick={() => setSubTab("destinations")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  subTab === "destinations"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[16px] mr-1 align-middle">
                  dns
                </span>
                Máy đích
              </button>
              <button
                onClick={() => setSubTab("sources")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  subTab === "sources"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[16px] mr-1 align-middle">
                  cloud
                </span>
                Nguồn
              </button>
              <button
                onClick={() => setSubTab("jobs")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  subTab === "jobs"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[16px] mr-1 align-middle">
                  history
                </span>
                Lịch sử
              </button>
            </div>

            {subTab === "destinations" && <DestinationsTab />}
            {subTab === "sources" && <SourcesTab />}
            {subTab === "jobs" && <JobsTab />}
          </div>
        )}

        {/* Tab: Lịch chạy */}
        {mainTab === "lich" && (
          <ScheduleTab
            connections={connections}
            scheduleData={schedulesQuery.data}
            isScheduleFetching={schedulesQuery.isFetching}
            onCreated={() => {
              schedulesQuery.refetch();
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
