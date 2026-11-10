import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { SshServer } from "../../../services/sshApi";
import { useServers, useDeleteServer, useConnectServer } from "../hooks/useServers";
import ServerFormModal from "../components/ServerFormModal";
import PageHeader from "../../../shared/components/PageHeader";
import Button, { IconButton } from "../../../shared/components/Button";
import StatusBadge from "../../../shared/components/StatusBadge";
import Icon from "../../../shared/components/Icon";
import { EmptyState, ErrorState, Skeleton } from "../../../shared/components/States";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { AUTH_TYPE_LABEL } from "../constants";
import StatStrip from "../../../shared/components/StatStrip";

export default function ServersPage() {
  const navigate = useNavigate();
  const serversQuery = useServers();
  const deleteMutation = useDeleteServer();
  const connectMutation = useConnectServer();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SshServer | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const servers = serversQuery.data;

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function handleTest(e: React.MouseEvent, server: SshServer) {
    e.stopPropagation();
    setTestingId(server.id);
    connectMutation.mutate(server.id, {
      onSuccess: () => toast.success(`${server.name}: Kết nối SSH thành công`),
      onError: (err) => toast.error(`${server.name}: ${errorMessage(err, "Kết nối thất bại")}`),
      onSettled: () => setTestingId(null),
    });
  }

  async function handleDelete(server: SshServer) {
    const ok = await confirm({
      title: "Xoá máy chủ?",
      message: (
        <>
          <b className="text-on-surface">{server.name}</b> ({server.host}) sẽ bị xoá khỏi InfraHub. Máy chủ thật và các container không bị ảnh hưởng.
        </>
      ),
      confirmLabel: "Xoá",
    });
    if (!ok) return;
    deleteMutation.mutate(server.id, {
      onSuccess: () => toast.success(`Đã xoá "${server.name}"`),
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  let body;
  if (serversQuery.isError && !servers) {
    body = <ErrorState message={errorMessage(serversQuery.error)} onRetry={() => serversQuery.refetch()} />;
  } else if (!servers) {
    body = (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-40 rounded-lg" />
        ))}
      </div>
    );
  } else if (servers.length === 0) {
    body = (
      <div className="bg-surface-container-low border border-outline-variant rounded-lg shadow-card">
        <EmptyState
          icon="dns"
          title="Chưa có máy chủ SSH"
          description="Thêm máy chủ để xem tài nguyên, quản lý Docker container và xem log."
          action={
            canWrite && (
              <Button variant="primary" icon="add" onClick={openAdd}>
                Thêm máy chủ
              </Button>
            )
          }
        />
      </div>
    );
  } else {
    body = (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {servers.map((s) => (
          <div
            key={s.id}
            role="link"
            tabIndex={0}
            onClick={() => navigate(`/servers/${s.id}`)}
            onKeyDown={(e) => e.key === "Enter" && navigate(`/servers/${s.id}`)}
            className="group bg-surface-container-low border border-outline-variant rounded-lg shadow-card p-4 flex flex-col gap-3 min-w-0 cursor-pointer transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 hover:border-outline/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={"h-9 w-9 rounded-lg flex items-center justify-center shrink-0 " + (s.status === "connected" ? "bg-success/10 text-success" : s.status === "error" ? "bg-error/10 text-error" : "bg-surface-container-high text-on-surface-variant")}>
                  <Icon name="dns" size={20} />
                </span>
                <h3 className="text-headline-sm text-on-surface truncate" title={s.name}>
                  {s.name}
                </h3>
              </div>
              {canWrite && (
                <div className="flex -mr-1.5 -mt-1 opacity-60 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                  <IconButton
                    icon="edit"
                    label={`Sửa ${s.name}`}
                    size="sm"
                    onClick={() => {
                      setEditing(s);
                      setFormOpen(true);
                    }}
                  />
                  <IconButton icon="delete" label={`Xoá ${s.name}`} size="sm" variant="danger" onClick={() => handleDelete(s)} />
                </div>
              )}
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-body-sm">
              <dt className="text-outline">Địa chỉ</dt>
              <dd className="text-on-surface-variant font-mono truncate">
                {s.username}@{s.host}:{s.port}
              </dd>
              <dt className="text-outline">Xác thực</dt>
              <dd className="text-on-surface-variant">{AUTH_TYPE_LABEL[s.auth_type] ?? s.auth_type}</dd>
            </dl>
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant mt-auto">
              <div className="flex items-center gap-2 min-w-0">
                <StatusBadge status={s.status} />
                <span className="text-body-sm text-outline truncate" title={formatTimestamp(s.last_connected_at)}>
                  {s.last_connected_at ? formatRelativeTime(s.last_connected_at) : "Chưa kết nối"}
                </span>
              </div>
              <Button size="sm" variant="ghost" icon="power" loading={testingId === s.id} onClick={(e) => handleTest(e, s)}>
                Kiểm tra
              </Button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <DashboardLayout title="Máy chủ SSH" onRefresh={() => serversQuery.refetch()} isRefreshing={serversQuery.isFetching}>
      <div className="flex flex-col gap-5">
        <PageHeader
          description="Kết nối máy chủ Linux qua SSH để xem tài nguyên và quản lý Docker container. Trạng thái tự kiểm tra mỗi 30 phút."
          actions={
            canWrite && (
              <Button variant="primary" icon="add" onClick={openAdd}>
                Thêm máy chủ
              </Button>
            )
          }
        />
        {(!servers || servers.length > 0) && (
          <StatStrip
            items={
              servers && [
                { label: "Tổng máy chủ", icon: "dns", value: servers.length },
                { label: "Kết nối được", icon: "check_circle", tone: "success", value: servers.filter((x) => x.status === "connected").length },
                {
                  label: "Lỗi / mất kết nối",
                  icon: "error",
                  tone: servers.some((x) => x.status !== "connected") ? "error" : "neutral",
                  value: servers.filter((x) => x.status !== "connected").length,
                },
                { label: "Xác thực bằng key", icon: "key", tone: "tertiary", value: servers.filter((x) => x.auth_type !== "password").length },
              ]
            }
          />
        )}
        {body}
      </div>
      <ServerFormModal open={formOpen} editing={editing} onClose={() => setFormOpen(false)} />
    </DashboardLayout>
  );
}
