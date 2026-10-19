import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import Tabs, { useTabParam } from "../../../shared/components/Tabs";
import { useConnections, useCreateBackup } from "../hooks/useBackups";
import QuickBackupCard from "../components/QuickBackupCard";
import BackupHistoryTable from "../components/BackupHistoryTable";
import ScheduleTab from "../components/ScheduleTab";
import StorageTargetsTab from "../../filesync/components/StorageTargetsTab";
import SyncJobsTab from "../../filesync/components/SyncJobsTab";
import SyncRunsTab from "../../filesync/components/SyncRunsTab";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";

const MAIN_TABS = ["db", "files", "schedules"] as const;
type MainTab = (typeof MAIN_TABS)[number];
const FILE_VIEWS = ["jobs", "targets", "runs"] as const;
type FileView = (typeof FILE_VIEWS)[number];

export default function BackupsSyncPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const canWrite = useCanWrite();
  const [tab, setTab] = useTabParam(MAIN_TABS, "db");
  const [fileView, setFileView] = useTabParam(FILE_VIEWS, "jobs", "view");
  const [selectedConnectionId, setSelectedConnectionId] = useState("");

  const connectionsQuery = useConnections();
  const createBackup = useCreateBackup();
  const connections = connectionsQuery.data;

  function handleStartBackup() {
    const id = selectedConnectionId || connections?.[0]?.id;
    if (!id) return;
    createBackup.mutate(id, {
      onSuccess: (res) => navigate(`/backups/${res.id}`),
      onError: (err) => toast.error(errorMessage(err, "Không bắt đầu được sao lưu")),
    });
  }

  function refresh() {
    queryClient.invalidateQueries({ queryKey: tab === "files" ? ["filesync"] : tab === "schedules" ? ["schedules"] : ["backups"] });
    connectionsQuery.refetch();
  }

  return (
    <DashboardLayout title="Sao lưu & Đồng bộ" onRefresh={refresh}>
      <div className="flex flex-col gap-5">
        <Tabs<MainTab>
          tabs={[
            { key: "db", label: "Sao lưu CSDL", icon: "backup" },
            { key: "files", label: "Đồng bộ file", icon: "sync_alt" },
            { key: "schedules", label: "Lịch chạy", icon: "schedule" },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === "db" && (
          <>
            <QuickBackupCard
              connections={connections}
              selectedId={selectedConnectionId}
              onSelect={setSelectedConnectionId}
              onStart={handleStartBackup}
              isStarting={createBackup.isPending}
              canWrite={canWrite}
            />
            <BackupHistoryTable connections={connections} />
          </>
        )}

        {tab === "files" && (
          <>
            <Tabs<FileView>
              variant="segment"
              className="self-start"
              tabs={[
                { key: "jobs", label: "Công việc đồng bộ", icon: "sync_alt" },
                { key: "targets", label: "Kho lưu trữ đích", icon: "hard_drive" },
                { key: "runs", label: "Lịch sử chạy", icon: "history" },
              ]}
              active={fileView}
              onChange={setFileView}
            />
            {fileView === "jobs" && <SyncJobsTab />}
            {fileView === "targets" && <StorageTargetsTab />}
            {fileView === "runs" && <SyncRunsTab />}
          </>
        )}

        {tab === "schedules" && <ScheduleTab connections={connections} />}
      </div>
    </DashboardLayout>
  );
}
