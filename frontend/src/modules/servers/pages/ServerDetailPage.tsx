import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { DockerContainer } from "../../../services/sshApi";
import { useServer, useContainers, useSystemInfo, useDiskUsage, useConnectServer, useContainerAction } from "../hooks/useServers";
import ServerFormModal from "../components/ServerFormModal";
import LogsModal from "../components/LogsModal";
import ServerPasswordGate from "../components/ServerPasswordGate";
import ServerTerminal from "../components/ServerTerminal";
import PageHeader from "../../../shared/components/PageHeader";
import Card, { CardHeader, InfoItem } from "../../../shared/components/Card";
import Button, { IconButton } from "../../../shared/components/Button";
import StatusBadge, { Badge } from "../../../shared/components/StatusBadge";
import DataTable, { Column } from "../../../shared/components/DataTable";
import Pagination from "../../../shared/components/Pagination";
import Tabs from "../../../shared/components/Tabs";
import { Input } from "../../../shared/components/Field";
import { EmptyState, ErrorState, ProgressBar, Skeleton } from "../../../shared/components/States";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { AUTH_TYPE_LABEL, CONTAINER_FILTERS, CONTAINER_STATE, CONTAINERS_PER_PAGE, ContainerFilter } from "../constants";

const BACK = { to: "/servers", label: "Máy chủ SSH" };
type Action = "start" | "stop" | "restart";

export default function ServerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();

  const [unlockedForId, setUnlockedForId] = useState<string | null>(null);
  const unlocked = unlockedForId === id;
  const [terminalOpen, setTerminalOpen] = useState(false);

  const serverQuery = useServer(id!);
  const server = serverQuery.data;
  const connected = server?.status === "connected";
  const containersQuery = useContainers(id!, unlocked && connected);
  const systemQuery = useSystemInfo(id!, unlocked && connected);
  const diskQuery = useDiskUsage(id!, unlocked && connected);
  const connectMutation = useConnectServer();
  const actionMutation = useContainerAction();

  const [editOpen, setEditOpen] = useState(false);
  const [logsContainer, setLogsContainer] = useState<DockerContainer | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ContainerFilter>("all");
  const [page, setPage] = useState(1);

  const containers = containersQuery.data;
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: containers?.length ?? 0, running: 0, exited: 0, paused: 0 };
    containers?.forEach((x) => {
      if (c[x.state] !== undefined) c[x.state]++;
    });
    return c;
  }, [containers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (containers ?? []).filter(
      (c) => (filter === "all" || c.state === filter) && (!q || c.name.toLowerCase().includes(q) || c.image.toLowerCase().includes(q) || c.id.startsWith(q)),
    );
  }, [containers, filter, search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / CONTAINERS_PER_PAGE));
  const pageRows = containers ? filtered.slice((page - 1) * CONTAINERS_PER_PAGE, page * CONTAINERS_PER_PAGE) : undefined;

  function handleConnect() {
    if (!id) return;
    connectMutation.mutate(id, {
      onSuccess: () => toast.success("Đã kết nối máy chủ"),
      onError: (err) => toast.error(errorMessage(err, "Không kết nối được")),
    });
  }

  async function handleAction(action: Action, c: DockerContainer) {
    if (!id) return;
    if (action !== "start") {
      const ok = await confirm({
        title: action === "stop" ? `Dừng container ${c.name}?` : `Khởi động lại ${c.name}?`,
        message: "Dịch vụ chạy trong container sẽ bị gián đoạn trong lúc thực hiện.",
        confirmLabel: action === "stop" ? "Dừng" : "Khởi động lại",
      });
      if (!ok) return;
    }
    const verb = action === "start" ? "khởi động" : action === "stop" ? "dừng" : "khởi động lại";
    actionMutation.mutate(
      { serverId: id, containerId: c.id, action },
      {
        onSuccess: () => toast.success(`Đã ${verb} ${c.name}`),
        onError: (err) => toast.error(errorMessage(err, `Không ${verb} được ${c.name}`)),
      },
    );
  }

  if (serverQuery.isPending) {
    return (
      <DashboardLayout title="Máy chủ SSH">
        <div className="flex flex-col gap-5">
          <PageHeader back={BACK} />
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (serverQuery.isError || !server) {
    return (
      <DashboardLayout title="Máy chủ SSH">
        <PageHeader back={BACK} />
        <ErrorState title="Không tìm thấy máy chủ" message={errorMessage(serverQuery.error, "")} onRetry={() => serverQuery.refetch()} />
      </DashboardLayout>
    );
  }

  const busy = actionMutation.isPending ? actionMutation.variables : null;

  const columns: Column<DockerContainer>[] = [
    {
      key: "name",
      header: "Container",
      primary: true,
      render: (c) => (
        <div className="min-w-0">
          <p className="text-on-surface truncate">{c.name}</p>
          <p className="text-body-sm text-on-surface-variant font-mono truncate" title={c.image}>
            {c.image}
          </p>
        </div>
      ),
    },
    {
      key: "state",
      header: "Trạng thái",
      render: (c) => {
        const meta = CONTAINER_STATE[c.state] ?? { label: c.state, tone: "neutral" as const };
        return (
          <div className="flex flex-col items-start gap-0.5">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            <span className="text-body-sm text-outline">{c.status}</span>
          </div>
        );
      },
    },
    {
      key: "ports",
      header: "Cổng",
      hideOnMobile: true,
      render: (c) => <span className="text-body-sm font-mono text-on-surface-variant break-all">{c.ports || "—"}</span>,
    },
    {
      key: "actions",
      header: <span className="sr-only">Thao tác</span>,
      align: "right",
      render: (c) => {
        const loadingAction = busy?.containerId === c.id ? busy.action : null;
        return (
          <div className="inline-flex items-center">
            <IconButton icon="article" label={`Xem log ${c.name}`} size="sm" onClick={() => setLogsContainer(c)} />
            {canWrite &&
              (c.state === "running" ? (
                <>
                  <IconButton icon="restart_alt" label={`Khởi động lại ${c.name}`} size="sm" loading={loadingAction === "restart"} disabled={!!busy} onClick={() => handleAction("restart", c)} />
                  <IconButton icon="stop" label={`Dừng ${c.name}`} size="sm" variant="danger" loading={loadingAction === "stop"} disabled={!!busy} onClick={() => handleAction("stop", c)} />
                </>
              ) : (
                <IconButton icon="play_arrow" label={`Khởi động ${c.name}`} size="sm" loading={loadingAction === "start"} disabled={!!busy} onClick={() => handleAction("start", c)} />
              ))}
          </div>
        );
      },
    },
  ];

  const sys = systemQuery.data;

  return (
    <DashboardLayout title="Máy chủ SSH" onRefresh={() => serverQuery.refetch()} isRefreshing={serverQuery.isFetching}>
      <div className="flex flex-col gap-5">
        <PageHeader
          back={BACK}
          title={
            <span className="flex flex-wrap items-center gap-3">
              {server.name}
              <StatusBadge status={server.status} />
            </span>
          }
          description={
            <span className="font-mono text-body-sm">
              {server.username}@{server.host}:{server.port}
            </span>
          }
          actions={
            unlocked ? (
              <>
                {connected && canWrite && (
                  <Button
                    icon="terminal"
                    variant={terminalOpen ? "primary" : "secondary"}
                    onClick={() => setTerminalOpen((v) => !v)}
                  >
                    {terminalOpen ? "Ẩn Terminal" : "Terminal"}
                  </Button>
                )}
                <Button icon={connected ? "sync" : "power"} onClick={handleConnect} loading={connectMutation.isPending} variant={connected ? "secondary" : "primary"}>
                  {connected ? "Kết nối lại" : "Kết nối"}
                </Button>
                {canWrite && (
                  <Button icon="edit" onClick={() => setEditOpen(true)}>
                    Sửa
                  </Button>
                )}
              </>
            ) : undefined
          }
        />

        {!unlocked ? (
          <ServerPasswordGate server={server} onUnlocked={() => setUnlockedForId(server.id)} />
        ) : !connected ? (
          <Card>
            <EmptyState
              icon="link_off"
              title={server.status === "error" ? "Kết nối lần trước bị lỗi" : "Chưa kết nối"}
              description="Kết nối để xem tài nguyên hệ thống, ổ đĩa, Docker container và sử dụng Terminal."
              action={
                <Button variant="primary" icon="power" onClick={handleConnect} loading={connectMutation.isPending}>
                  Kết nối
                </Button>
              }
            />
          </Card>
        ) : (
          <>
            {terminalOpen && canWrite && (
              <ServerTerminal server={server} onClose={() => setTerminalOpen(false)} />
            )}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="flex flex-col gap-4">
                <CardHeader title="Hệ thống" icon="memory" />
                {!sys ? (
                  systemQuery.isError ? (
                    <ErrorState variant="inline" message={errorMessage(systemQuery.error)} onRetry={() => systemQuery.refetch()} />
                  ) : (
                    <Skeleton className="h-24 w-full" />
                  )
                ) : (
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <InfoItem label="Hostname" mono>
                      {sys.hostname}
                    </InfoItem>
                    <InfoItem label="Hệ điều hành">{sys.os}</InfoItem>
                    <InfoItem label="Thời gian chạy">{sys.uptime}</InfoItem>
                    <InfoItem label="CPU">{sys.cpuCount} nhân</InfoItem>
                    <InfoItem label="Bộ nhớ">
                      {sys.memory.used} / {sys.memory.total}
                    </InfoItem>
                    <InfoItem label="Xác thực">{AUTH_TYPE_LABEL[server.auth_type] ?? server.auth_type}</InfoItem>
                    <InfoItem label="Kết nối lần cuối" className="col-span-2">
                      <span title={formatTimestamp(server.last_connected_at)}>{formatRelativeTime(server.last_connected_at)}</span>
                    </InfoItem>
                  </dl>
                )}
              </Card>

              <Card className="flex flex-col gap-4">
                <CardHeader title="Ổ đĩa" icon="hard_drive" />
                {!diskQuery.data ? (
                  diskQuery.isError ? (
                    <ErrorState variant="inline" message={errorMessage(diskQuery.error)} onRetry={() => diskQuery.refetch()} />
                  ) : (
                    <Skeleton className="h-24 w-full" />
                  )
                ) : diskQuery.data.length === 0 ? (
                  <p className="text-body-md text-on-surface-variant">Không đọc được thông tin ổ đĩa.</p>
                ) : (
                  <ul className="flex flex-col gap-4">
                    {diskQuery.data.map((d) => {
                      const pct = parseInt(d.usePercent) || 0;
                      return (
                        <li key={`${d.filesystem}-${d.mounted}`} className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-3 text-body-sm">
                            <span className="font-mono text-on-surface truncate" title={d.filesystem}>
                              {d.mounted}
                            </span>
                            <span className="text-on-surface-variant tabular-nums shrink-0">
                              {d.used} / {d.size} · còn {d.available}
                            </span>
                          </div>
                          <ProgressBar value={pct} tone={pct >= 90 ? "error" : pct >= 75 ? "warning" : "primary"} showValue />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardHeader title="Docker container" description={containers ? `${containers.length} container` : undefined} />
                <div className="flex flex-wrap items-center gap-2">
                  <Tabs<ContainerFilter>
                    variant="segment"
                    tabs={CONTAINER_FILTERS.map((f) => ({ key: f.key, label: f.label, count: containers ? counts[f.key] : undefined }))}
                    active={filter}
                    onChange={(f) => {
                      setFilter(f);
                      setPage(1);
                    }}
                  />
                  <Input
                    icon="search"
                    type="search"
                    aria-label="Tìm container"
                    placeholder="Tên, image hoặc ID…"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="w-full sm:w-56"
                  />
                </div>
              </div>
              <DataTable
                columns={columns}
                rows={pageRows}
                rowKey={(c) => c.id}
                loading={containersQuery.isPending}
                error={containersQuery.error}
                onRetry={() => containersQuery.refetch()}
                empty={
                  <EmptyState
                    compact
                    icon={containers?.length ? "search_off" : "deployed_code"}
                    title={containers?.length ? "Không có container khớp bộ lọc" : "Máy chủ chưa có container nào"}
                  />
                }
                footer={<Pagination page={page} totalPages={totalPages} total={filtered.length} pageSize={CONTAINERS_PER_PAGE} onPageChange={setPage} />}
              />
            </div>
          </>
        )}
      </div>

      <ServerFormModal open={editOpen} editing={server} onClose={() => setEditOpen(false)} />
      {id && <LogsModal serverId={id} container={logsContainer} onClose={() => setLogsContainer(null)} />}
    </DashboardLayout>
  );
}
