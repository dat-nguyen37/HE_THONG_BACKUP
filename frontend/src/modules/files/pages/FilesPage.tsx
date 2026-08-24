import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  useStorageStats,
  useDirectories,
  useConnectionFiles,
  useConnections,
  useDeleteFile,
  useDeleteFilesByConnection,
} from "../hooks/useFiles";
import StorageStatsCard from "../components/StorageStatsCard";
import ConnectionFileList from "../components/ConnectionFileList";
import RetentionTab from "../components/RetentionTab";
import FilesPageSkeleton from "../components/FilesPageSkeleton";

type TabType = "files" | "retention";

export default function FilesPage() {
  const [activeTab, setActiveTab] = useState<TabType>("files");
  const [dirPage, setDirPage] = useState(1);
  const [expandedConnection, setExpandedConnection] = useState<string | null>(
    null
  );
  const [filePage, setFilePage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const dirLimit = 10;
  const fileLimit = 10;

  const statsQuery = useStorageStats();
  const connectionsQuery = useConnections();
  const directoriesQuery = useDirectories(dirPage, dirLimit);
  const connectionFilesQuery = useConnectionFiles(
    expandedConnection || "",
    filePage,
    fileLimit,
    !!expandedConnection
  );
  const deleteFileMutation = useDeleteFile();
  const deleteAllMutation = useDeleteFilesByConnection();

  const directories = directoriesQuery.data?.directories ?? [];
  const dirTotalPages = directoriesQuery.data?.totalPages ?? 1;
  const dirTotal = directoriesQuery.data?.total ?? 0;
  const connectionFiles = connectionFilesQuery.data?.files ?? [];
  const fileTotalPages = connectionFilesQuery.data?.totalPages ?? 1;
  const fileTotal = connectionFilesQuery.data?.total ?? 0;
  const connections = connectionsQuery.data ?? [];

  const showSkeleton = statsQuery.isPending;

  function handleToggleConnection(connectionId: string) {
    if (expandedConnection === connectionId) {
      setExpandedConnection(null);
      setFilePage(1);
    } else {
      setExpandedConnection(connectionId);
      setFilePage(1);
    }
  }

  function handleDeleteFile(fileId: string) {
    if (!confirm("Are you sure you want to delete this file?")) return;
    setDeletingId(fileId);
    deleteFileMutation.mutate(fileId, {
      onSettled: () => setDeletingId(null),
    });
  }

  function handleDeleteAllFiles(connectionId: string, connectionName: string) {
    if (
      !confirm(
        `Delete ALL backup files for "${connectionName}"? This cannot be undone.`
      )
    )
      return;
    deleteAllMutation.mutate(connectionId, {
      onSuccess: () => {
        setExpandedConnection(null);
      },
    });
  }

  function handleFilePageChange(page: number) {
    setFilePage(page);
    if (expandedConnection) {
      connectionFilesQuery.refetch();
    }
  }

  if (showSkeleton) {
    return (
      <DashboardLayout title="Kho lưu trữ">
        <FilesPageSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Kho lưu trữ">
      <StorageStatsCard stats={statsQuery.data} />

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-surface-container-low border border-outline-variant rounded-lg p-1 w-fit">
        <button
          onClick={() => setActiveTab("files")}
          className={`px-4 py-2 rounded font-label-md text-label-md transition-all ${
            activeTab === "files"
              ? "bg-primary text-on-primary"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[16px] mr-1.5 align-middle">
            folder
          </span>
          Files
        </button>
        <button
          onClick={() => setActiveTab("retention")}
          className={`px-4 py-2 rounded font-label-md text-label-md transition-all ${
            activeTab === "retention"
              ? "bg-primary text-on-primary"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[16px] mr-1.5 align-middle">
            schedule
          </span>
          Tự động xóa
        </button>
      </div>

      {directoriesQuery.error && (
        <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
          {directoriesQuery.error.message}
        </div>
      )}

      {/* Files Tab */}
      {activeTab === "files" && (
        <div>
          <ConnectionFileList
            directories={directories}
            expandedConnection={expandedConnection}
            connectionFiles={connectionFiles}
            filePage={filePage}
            fileTotalPages={fileTotalPages}
            fileTotal={fileTotal}
            loadingFiles={connectionFilesQuery.isFetching}
            deletingId={deletingId}
            onToggleConnection={handleToggleConnection}
            onDeleteFile={handleDeleteFile}
            onDeleteAllFiles={handleDeleteAllFiles}
            onFilePageChange={handleFilePageChange}
          />

          {/* Directory Pagination */}
          {dirTotalPages > 1 && (
            <div className="flex items-center justify-between mt-4 p-4 bg-surface-container-low border border-outline-variant rounded-xl">
              <span className="text-on-surface-variant text-sm">
                Trang {dirPage} / {dirTotalPages} ({dirTotal} thư mục)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setDirPage((p) => Math.max(1, p - 1))}
                  disabled={dirPage === 1}
                  className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                >
                  ← Trước
                </button>
                <button
                  onClick={() =>
                    setDirPage((p) => Math.min(dirTotalPages, p + 1))
                  }
                  disabled={dirPage === dirTotalPages}
                  className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                >
                  Sau →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Retention Tab */}
      {activeTab === "retention" && <RetentionTab connections={connections} />}
    </DashboardLayout>
  );
}
