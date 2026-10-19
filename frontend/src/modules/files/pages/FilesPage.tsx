import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { useStorageStats, useDirectories, useConnections } from "../hooks/useFiles";
import StorageStatsCard from "../components/StorageStatsCard";
import ConnectionFileList from "../components/ConnectionFileList";
import RetentionTab from "../components/RetentionTab";
import Tabs, { useTabParam } from "../../../shared/components/Tabs";
import Pagination from "../../../shared/components/Pagination";
import { EmptyState, ErrorState, Skeleton } from "../../../shared/components/States";
import { errorMessage } from "../../../shared/providers/ToastProvider";

const TABS = ["files", "retention"] as const;
type Tab = (typeof TABS)[number];
const DIR_PAGE_SIZE = 10;

export default function FilesPage() {
  const [tab, setTab] = useTabParam(TABS, "files");
  const [dirPage, setDirPage] = useState(1);
  const statsQuery = useStorageStats();
  const connectionsQuery = useConnections();
  const directoriesQuery = useDirectories(dirPage, DIR_PAGE_SIZE);
  const dirs = directoriesQuery.data;

  function refresh() {
    statsQuery.refetch();
    directoriesQuery.refetch();
  }

  return (
    <DashboardLayout title="Kho lưu trữ" onRefresh={refresh} isRefreshing={statsQuery.isFetching || directoriesQuery.isFetching}>
      <div className="flex flex-col gap-5">
        <StorageStatsCard stats={statsQuery.data} isError={statsQuery.isError} onRetry={() => statsQuery.refetch()} retrying={statsQuery.isFetching} />

        <Tabs<Tab>
          tabs={[
            { key: "files", label: "Bản sao lưu", icon: "folder", count: dirs?.total },
            { key: "retention", label: "Thời gian lưu giữ", icon: "auto_delete" },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === "files" &&
          (directoriesQuery.isError && !dirs ? (
            <ErrorState message={errorMessage(directoriesQuery.error)} onRetry={() => directoriesQuery.refetch()} />
          ) : !dirs ? (
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))}
            </div>
          ) : dirs.directories.length === 0 ? (
            <div className="bg-surface-container-low border border-outline-variant rounded-lg shadow-card">
              <EmptyState icon="folder_off" title="Chưa có bản sao lưu nào trên MinIO" description="Bản sao lưu hoàn thành sẽ xuất hiện ở đây, nhóm theo CSDL." />
            </div>
          ) : (
            <>
              <ConnectionFileList key={dirPage} directories={dirs.directories} />
              {dirs.totalPages > 1 && (
                <Pagination page={dirs.page} totalPages={dirs.totalPages} total={dirs.total} pageSize={DIR_PAGE_SIZE} onPageChange={setDirPage} className="px-0" />
              )}
            </>
          ))}

        {tab === "retention" && <RetentionTab connections={connectionsQuery.data ?? []} />}
      </div>
    </DashboardLayout>
  );
}
