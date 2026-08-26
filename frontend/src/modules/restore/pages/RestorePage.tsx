import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  useRestores,
  useCompletedBackups,
  useConnections,
} from "../hooks/useRestores";
import CreateRestoreInline from "../components/CreateRestoreInline";
import RestoresTable from "../components/RestoresTable";
import RestoreListSkeleton from "../components/RestoreListSkeleton";

export default function RestorePage() {
  const [page, setPage] = useState(1);
  const limit = 10;
  const [showForm, setShowForm] = useState(false);

  const restoresQuery = useRestores(page, limit);
  const backupsQuery = useCompletedBackups();
  const connectionsQuery = useConnections();

  function handleRefresh() {
    restoresQuery.refetch();
    backupsQuery.refetch();
    connectionsQuery.refetch();
  }

  const restores = restoresQuery.data?.items ?? [];
  const totalPages = restoresQuery.data?.totalPages ?? 1;
  const total = restoresQuery.data?.total ?? 0;
  const backups = backupsQuery.data ?? [];
  const connections = connectionsQuery.data ?? [];

  const showSkeleton = restoresQuery.isPending;

  return (
    <DashboardLayout title="Khôi phục" onRefresh={handleRefresh} isRefreshing={restoresQuery.isFetching}>
      <div className="flex items-center justify-between mb-6">
        <p className="text-on-surface-variant text-sm">
          {total} lượt khôi phục
        </p>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-primary text-on-primary px-4 py-2.5 rounded-lg font-label-md text-label-md flex items-center gap-1.5 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">
              history
            </span>
            Khôi phục mới
          </button>
        )}
      </div>

      {restoresQuery.error && (
        <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
          {restoresQuery.error.message}
        </div>
      )}

      {/* Inline Form */}
      {showForm && (
        <CreateRestoreInline
          backups={backups}
          connections={connections}
          onClose={() => setShowForm(false)}
        />
      )}

      {showSkeleton ? (
        <RestoreListSkeleton />
      ) : restores.length === 0 && !showForm ? (
        <div className="text-center py-20 bg-surface-container-low border border-outline-variant rounded-xl">
          <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">
            history
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">
            Chưa có lượt khôi phục nào
          </h2>
          <p className="text-on-surface-variant">
            Tạo lượt khôi phục để phục hồi dữ liệu.
          </p>
        </div>
      ) : (
        <RestoresTable
          restores={restores}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}
    </DashboardLayout>
  );
}
