import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { useServers, useDeleteServer } from "../hooks/useServers";
import ServerCard from "../components/ServerCard";
import ServerFormInline from "../components/ServerFormInline";
import ServersSkeleton from "../components/ServersSkeleton";
import EmptyState from "../components/EmptyState";

export default function ServersPage() {
  const serversQuery = useServers();
  const deleteMutation = useDeleteServer();

  function handleRefresh() {
    serversQuery.refetch();
  }

  const [showForm, setShowForm] = useState(false);

  const servers = serversQuery.data ?? [];
  const showSkeleton = serversQuery.isPending;

  function handleDelete(id: string) {
    if (!confirm("Xóa server này?")) return;
    deleteMutation.mutate(id);
  }

  return (
    <DashboardLayout title="Máy chủ SSH" onRefresh={handleRefresh} isRefreshing={serversQuery.isFetching}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-on-surface text-lg font-semibold">
              Quản lý máy chủ
            </h2>
            <p className="text-on-surface-variant text-sm">
              Quản lý kết nối SSH đến các máy chủ Ubuntu
            </p>
          </div>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Thêm server
            </button>
          )}
        </div>

        {serversQuery.error && (
          <div className="bg-error/10 border border-error/20 rounded-xl p-4 text-error text-sm">
            {serversQuery.error.message}
          </div>
        )}

        {/* Inline Form */}
        {showForm && (
          <ServerFormInline onClose={() => setShowForm(false)} />
        )}

        {/* Server List */}
        {showSkeleton ? (
          <ServersSkeleton />
        ) : servers.length === 0 && !showForm ? (
          <EmptyState onAdd={() => setShowForm(true)} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {servers.map((server) => (
              <ServerCard
                key={server.id}
                server={server}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
