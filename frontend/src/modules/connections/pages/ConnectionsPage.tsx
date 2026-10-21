import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { Connection } from "../../../shared/types";
import { useConnections } from "../hooks/useConnections";
import ConnectionCard from "../components/ConnectionCard";
import ConnectionFormModal from "../components/ConnectionFormModal";
import PageHeader from "../../../shared/components/PageHeader";
import Button from "../../../shared/components/Button";
import { Input } from "../../../shared/components/Field";
import { EmptyState, ErrorState, Skeleton } from "../../../shared/components/States";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import StatStrip from "../../../shared/components/StatStrip";
import { formatFileSize } from "../../../shared/utils/format";

export default function ConnectionsPage() {
  const connectionsQuery = useConnections();
  const canWrite = useCanWrite();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Connection | null>(null);

  const connections = connectionsQuery.data;
  const q = search.trim().toLowerCase();
  const filtered = (connections ?? []).filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.type.toLowerCase().includes(q) ||
      c.databaseName.toLowerCase().includes(q) ||
      c.host.toLowerCase().includes(q),
  );

  const connectedCount = (connections ?? []).filter((c) => c.status === "connected").length;
  const brokenCount = (connections ?? []).filter((c) => c.status === "disconnected" || c.status === "error").length;
  const measured = (connections ?? []).filter((c) => c.sizeBytes !== null);

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(conn: Connection) {
    setEditing(conn);
    setFormOpen(true);
  }

  let body;
  if (connectionsQuery.isError && !connections) {
    body = (
      <ErrorState
        message={connectionsQuery.error instanceof Error ? connectionsQuery.error.message : undefined}
        onRetry={() => connectionsQuery.refetch()}
        retrying={connectionsQuery.isFetching}
      />
    );
  } else if (!connections) {
    body = (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[154px] rounded-lg" />
        ))}
      </div>
    );
  } else if (connections.length === 0) {
    body = (
      <div className="bg-surface-container-low border border-outline-variant rounded-lg shadow-card">
        <EmptyState
          icon="database"
          title="Chưa có kết nối CSDL"
          description="Thêm kết nối PostgreSQL, MySQL, MongoDB hoặc MSSQL để bắt đầu sao lưu."
          action={
            canWrite && (
              <Button variant="primary" icon="add" onClick={openAdd}>
                Thêm kết nối
              </Button>
            )
          }
        />
      </div>
    );
  } else if (filtered.length === 0) {
    body = <EmptyState compact icon="search_off" title={`Không có kết nối khớp "${search}"`} />;
  } else {
    body = (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((conn) => (
          <ConnectionCard key={conn.id} connection={conn} onEdit={openEdit} canEdit={canWrite} />
        ))}
      </div>
    );
  }

  return (
    <DashboardLayout title="Kết nối CSDL" onRefresh={() => connectionsQuery.refetch()} isRefreshing={connectionsQuery.isFetching}>
      <div className="flex flex-col gap-5">
        <PageHeader
          description={
            connections && connections.length > 0
              ? `${connections.length} kết nối · ${connectedCount} đang hoạt động`
              : "Các CSDL được sao lưu lên MinIO."
          }
          actions={
            <>
              {connections && connections.length > 0 && (
                <Input
                  icon="search"
                  type="search"
                  placeholder="Tìm theo tên, host, CSDL…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full sm:w-64"
                  aria-label="Tìm kết nối"
                />
              )}
              {canWrite && (
                <Button variant="primary" icon="add" onClick={openAdd}>
                  Thêm kết nối
                </Button>
              )}
            </>
          }
        />
        {(!connections || connections.length > 0) && (
          <StatStrip
            items={
              connections && [
                { label: "Tổng kết nối", icon: "database", value: connections.length },
                { label: "Đang hoạt động", icon: "check_circle", tone: "success", value: connectedCount },
                { label: "Mất kết nối / lỗi", icon: "error", tone: brokenCount > 0 ? "error" : "neutral", value: brokenCount },
                {
                  label: "Tổng dung lượng CSDL",
                  icon: "hard_drive",
                  tone: "tertiary",
                  value: formatFileSize(measured.reduce((s, c) => s + (c.sizeBytes ?? 0), 0)),
                  hint: measured.length < connections.length ? `${measured.length}/${connections.length} đã đo` : undefined,
                },
              ]
            }
          />
        )}
        {body}
      </div>

      <ConnectionFormModal open={formOpen} editingConnection={editing} onClose={() => setFormOpen(false)} />
    </DashboardLayout>
  );
}
