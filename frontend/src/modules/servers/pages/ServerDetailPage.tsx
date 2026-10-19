import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { DockerContainer } from "../../../services/sshApi";
import {
  useServer,
  useContainers,
  useSystemInfo,
  useDiskUsage,
  useConnectServer,
  useContainerAction,
} from "../hooks/useServers";
import { CONTAINER_FILTERS, ITEMS_PER_PAGE } from "../constants";
import ServerInfoCard from "../components/ServerInfoCard";
import SystemInfoCard from "../components/SystemInfoCard";
import DiskUsageCard from "../components/DiskUsageCard";
import ContainerCard from "../components/ContainerCard";
import LogsModal from "../components/LogsModal";
import DetailSkeleton from "../components/DetailSkeleton";

export default function ServerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const serverQuery = useServer(id!);
  const isConnected = serverQuery.data?.status === "connected";

  const containersQuery = useContainers(id!, isConnected);
  const systemInfoQuery = useSystemInfo(id!, isConnected);
  const diskUsageQuery = useDiskUsage(id!, isConnected);
  const connectMutation = useConnectServer();
  const containerActionMutation = useContainerAction();

  const [search, setSearch] = useState("");
  const [filterState, setFilterState] = useState<
    "all" | "running" | "exited" | "paused"
  >("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [logsContainer, setLogsContainer] = useState<DockerContainer | null>(
    null
  );

  const containers = containersQuery.data ?? [];

  // State counts
  const stateCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: containers.length,
      running: 0,
      exited: 0,
      paused: 0,
    };
    containers.forEach((c) => {
      if (counts[c.state] !== undefined) counts[c.state]++;
    });
    return counts;
  }, [containers]);

  // Filter + search
  const filteredContainers = useMemo(() => {
    let result = containers;
    if (filterState !== "all") {
      result = result.filter((c) => c.state === filterState);
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.image.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q)
      );
    }
    return result;
  }, [containers, filterState, search]);

  const totalPages = Math.ceil(filteredContainers.length / ITEMS_PER_PAGE);
  const paginatedContainers = filteredContainers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  function handleConnect() {
    if (!id) return;
    connectMutation.mutate(id, {
      onSuccess: async () => {
        await serverQuery.refetch();
        // Ép tải lại các thông tin chi tiết ngay sau khi kết nối thành công
        containersQuery.refetch();
        systemInfoQuery.refetch();
        diskUsageQuery.refetch();
      },
    });
  }

  function handleContainerAction(
    action: "start" | "stop" | "restart",
    containerId: string
  ) {
    if (!id) return;
    // Stop / restart làm gián đoạn dịch vụ đang chạy → hỏi lại trước
    if (action !== "start") {
      const label = action === "stop" ? "dừng" : "khởi động lại";
      if (!window.confirm(`Bạn chắc chắn muốn ${label} container "${containerId}"? Dịch vụ trong container sẽ bị gián đoạn.`)) {
        return;
      }
    }
    containerActionMutation.mutate({
      serverId: id,
      containerId,
      action,
    });
  }

  if (serverQuery.isPending) {
    return (
      <DashboardLayout title="Server Details">
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  const server = serverQuery.data;

  return (
    <DashboardLayout title={server?.name || "Server Details"}>
      <div className="space-y-6">
        {/* Back button */}
        <button
          onClick={() => navigate("/servers")}
          className="flex items-center gap-1 text-on-surface-variant hover:text-on-surface text-sm"
        >
          <span className="material-symbols-outlined text-[18px]">
            arrow_back
          </span>
          Back to Servers
        </button>

        {serverQuery.error && (
          <div className="bg-error/10 border border-error/20 rounded-xl p-4 text-error text-sm">
            {serverQuery.error.message}
          </div>
        )}

        {/* Server Info */}
        {server && (
          <ServerInfoCard
            server={server}
            isConnecting={connectMutation.isPending}
            onConnect={handleConnect}
          />
        )}

        {/* System Info + Disk Usage */}
        {isConnected && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SystemInfoCard info={systemInfoQuery.data} />
            <DiskUsageCard disks={diskUsageQuery.data ?? []} />
          </div>
        )}

        {/* Containers */}
        {isConnected && (
          <div>
            {/* Header + Refresh */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-on-surface font-semibold">
                Docker Containers
                <span className="text-on-surface-variant font-normal text-sm ml-2">
                  ({containers.length})
                </span>
              </h3>
              <button
                onClick={() => containersQuery.refetch()}
                className="flex items-center gap-1 text-sm text-primary hover:underline"
              >
                <span className="material-symbols-outlined text-[16px]">
                  refresh
                </span>
                Refresh
              </button>
            </div>

            {/* Search + Filter */}
            {containers.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-[18px]">
                    search
                  </span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by name, image, or ID..."
                    className="w-full h-10 pl-10 pr-4 bg-surface-container border border-outline-variant rounded-lg text-on-surface text-sm focus:border-primary outline-none"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        close
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex gap-1 p-1 bg-surface-container rounded-lg border border-outline-variant">
                  {CONTAINER_FILTERS.map((state) => (
                    <button
                      key={state}
                      onClick={() => {
                        setFilterState(state);
                        setCurrentPage(1);
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                        filterState === state
                          ? "bg-primary text-on-primary shadow-sm"
                          : "text-on-surface-variant hover:bg-on-surface/5"
                      }`}
                    >
                      {state !== "all" && (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            state === "running"
                              ? "bg-green-500"
                              : state === "exited"
                                ? "bg-red-500"
                                : "bg-yellow-500"
                          }`}
                        />
                      )}
                      {state === "all"
                        ? "All"
                        : state === "exited"
                          ? "Stopped"
                          : state.charAt(0).toUpperCase() + state.slice(1)}
                      <span
                        className={`text-[10px] px-1 py-0.5 rounded-full ${
                          filterState === state
                            ? "bg-on-primary/20 text-on-primary"
                            : "bg-on-surface/10 text-on-surface-variant"
                        }`}
                      >
                        {stateCounts[state]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* No results */}
            {containers.length > 0 && filteredContainers.length === 0 && (
              <div className="text-center py-8 bg-surface-container rounded-xl border border-outline-variant">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant/30 mb-2">
                  search_off
                </span>
                <p className="text-on-surface-variant text-sm">
                  No containers match your search
                </p>
                <button
                  onClick={() => {
                    setSearch("");
                    setFilterState("all");
                  }}
                  className="mt-2 text-primary text-sm hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}

            {/* Empty state */}
            {containers.length === 0 && (
              <div className="text-center py-8 bg-surface-container rounded-xl border border-outline-variant">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant/30 mb-2">
                  inventory_2
                </span>
                <p className="text-on-surface-variant text-sm">
                  No containers found
                </p>
              </div>
            )}

            {/* Container List */}
            {paginatedContainers.length > 0 && (
              <div className="space-y-3">
                {paginatedContainers.map((container) => (
                  <ContainerCard
                    key={container.id}
                    container={container}
                    actionLoading={
                      containerActionMutation.isPending
                        ? `${containerActionMutation.variables?.action}-${containerActionMutation.variables?.containerId}`
                        : null
                    }
                    onAction={handleContainerAction}
                    onViewLogs={setLogsContainer}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4">
                <p className="text-sm text-on-surface-variant">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(
                    currentPage * ITEMS_PER_PAGE,
                    filteredContainers.length
                  )}{" "}
                  of {filteredContainers.length}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    className="px-3 py-1.5 text-sm rounded-lg border border-outline-variant text-on-surface hover:bg-on-surface/5 disabled:opacity-50 transition-colors"
                  >
                    Previous
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let page: number;
                    if (totalPages <= 5) {
                      page = i + 1;
                    } else if (currentPage <= 3) {
                      page = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      page = totalPages - 4 + i;
                    } else {
                      page = currentPage - 2 + i;
                    }
                    return (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                          currentPage === page
                            ? "bg-primary text-on-primary"
                            : "text-on-surface-variant hover:bg-on-surface/5"
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}
                  <button
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage >= totalPages}
                    className="px-3 py-1.5 text-sm rounded-lg border border-outline-variant text-on-surface hover:bg-on-surface/5 disabled:opacity-50 transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Not connected state */}
        {server && !isConnected && (
          <div className="text-center py-12 bg-surface-container rounded-xl border border-outline-variant">
            <span className="material-symbols-outlined text-6xl text-on-surface-variant/30 mb-4">
              wifi_off
            </span>
            <h3 className="text-on-surface font-medium mb-2">Not connected</h3>
            <p className="text-on-surface-variant text-sm mb-4">
              Connect to this server to view and manage containers
            </p>
            <button
              onClick={handleConnect}
              disabled={connectMutation.isPending}
              className="px-6 py-2.5 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {connectMutation.isPending ? "Connecting..." : "Connect to Server"}
            </button>
          </div>
        )}

        {/* Logs Modal */}
        {logsContainer && id && (
          <LogsModal
            serverId={id}
            container={logsContainer}
            onClose={() => setLogsContainer(null)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
