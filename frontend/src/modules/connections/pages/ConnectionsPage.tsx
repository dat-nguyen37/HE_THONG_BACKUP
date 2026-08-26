import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { Connection } from "../../../shared/types";
import { useConnections, useConnectionHealth } from "../hooks/useConnections";
import ConnectionCard from "../components/ConnectionCard";
import ConnectionFormInline from "../components/ConnectionFormInline";
import SystemHealth from "../components/SystemHealth";
import ConnectionsSkeleton from "../components/ConnectionsSkeleton";
import EmptyState from "../components/EmptyState";

export default function ConnectionsPage() {
  const connectionsQuery = useConnections();
  const healthQuery = useConnectionHealth();

  const isRefreshing = connectionsQuery.isFetching;

  function handleRefresh() {
    connectionsQuery.refetch();
    healthQuery.refetch();
  }

  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingConnection, setEditingConnection] = useState<Connection | null>(
    null
  );

  const connections = connectionsQuery.data ?? [];
  const showSkeleton = connectionsQuery.isPending;

  function openAddForm() {
    setEditingConnection(null);
    setShowForm(true);
  }

  function openEditForm(conn: Connection) {
    setEditingConnection(conn);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingConnection(null);
  }

  const filtered = connections.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.databaseName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout title="Kết nối Database" onRefresh={handleRefresh} isRefreshing={isRefreshing}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
            search
          </span>
          <input
            type="text"
            placeholder="Tìm kiếm kết nối..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-surface-container-lowest border border-outline-variant rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-primary transition-all placeholder:text-on-surface-variant/50 w-64"
          />
        </div>
        {!showForm && (
          <button
            onClick={openAddForm}
            className="bg-primary text-on-primary-container px-4 py-2.5 rounded-lg font-label-md text-label-md flex items-center gap-1.5 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Thêm kết nối
          </button>
        )}
      </div>

      {connectionsQuery.error && (
        <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
          {connectionsQuery.error.message}
        </div>
      )}

      {/* Inline Form */}
      {showForm && (
        <ConnectionFormInline
          editingConnection={editingConnection}
          onClose={closeForm}
        />
      )}

      {showSkeleton ? (
        <ConnectionsSkeleton />
      ) : connections.length === 0 && !showForm ? (
        <EmptyState onAdd={openAddForm} />
      ) : (
        <>
          {/* Connections Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {filtered.map((conn) => (
              <ConnectionCard
                key={conn.id}
                connection={conn}
                onEdit={openEditForm}
              />
            ))}
          </div>

          {/* System Health */}
          <SystemHealth health={healthQuery.data} />
        </>
      )}
    </DashboardLayout>
  );
}
