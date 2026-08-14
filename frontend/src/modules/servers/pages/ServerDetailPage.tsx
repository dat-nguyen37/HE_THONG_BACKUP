import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  sshApi,
  SshServer,
  DockerContainer,
  DiskUsage,
  SystemInfo,
} from "../../../services/sshApi";
import { ApiError } from "../../../services/api";
import DashboardLayout from "../../../shared/components/DashboardLayout";

const ITEMS_PER_PAGE = 10;

export default function ServerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [server, setServer] = useState<SshServer | null>(null);
  const [containers, setContainers] = useState<DockerContainer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Search, filter, pagination state
  const [search, setSearch] = useState("");
  const [filterState, setFilterState] = useState<
    "all" | "running" | "exited" | "paused" | "other"
  >("all");
  const [currentPage, setCurrentPage] = useState(1);

  // Logs modal state
  const [showLogs, setShowLogs] = useState(false);
  const [logsContainer, setLogsContainer] = useState<DockerContainer | null>(
    null,
  );
  const [logs, setLogs] = useState("");
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsTail, setLogsTail] = useState(200);
  const [logsSince, setLogsSince] = useState("");
  const [logsUntil, setLogsUntil] = useState("");
  const [logsPreset, setLogsPreset] = useState<string>("all");

  // System info state
  const [diskUsage, setDiskUsage] = useState<DiskUsage[]>([]);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);

  useEffect(() => {
    if (id) loadServer(id);
  }, [id]);

  async function loadServer(serverId: string) {
    setIsLoading(true);
    try {
      const data = await sshApi.getServer(serverId);
      setServer(data);
      if (data.status === "connected") {
        await Promise.all([
          loadContainers(serverId),
          loadSystemInfo(serverId),
          loadDiskUsage(serverId),
        ]);
      }
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadContainers(serverId: string) {
    try {
      const data = await sshApi.listContainers(serverId);
      setContainers(data);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  }

  async function loadSystemInfo(serverId: string) {
    try {
      const data = await sshApi.getSystemInfo(serverId);
      setSystemInfo(data);
    } catch (err) {
      // Silent fail - non-critical
    }
  }

  async function loadDiskUsage(serverId: string) {
    try {
      const data = await sshApi.getDiskUsage(serverId);
      setDiskUsage(data);
    } catch (err) {
      // Silent fail - non-critical
    }
  }

  async function handleConnect() {
    if (!id) return;
    setIsConnecting(true);
    setError(null);
    try {
      await sshApi.connect(id);
      await loadServer(id);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    } finally {
      setIsConnecting(false);
    }
  }

  async function handleContainerAction(
    action: "start" | "stop" | "restart",
    containerId: string,
  ) {
    if (!id) return;
    setActionLoading(`${action}-${containerId}`);
    try {
      if (action === "start") await sshApi.startContainer(id, containerId);
      else if (action === "stop") await sshApi.stopContainer(id, containerId);
      else await sshApi.restartContainer(id, containerId);
      await loadContainers(id);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleViewLogs(
    container: DockerContainer,
    since?: string,
    until?: string,
    tail?: number,
  ) {
    if (!id) return;
    setLogsContainer(container);
    setShowLogs(true);
    setLogsLoading(true);
    try {
      // tail = -1 means "All" (don't send tail param)
      const actualTail = tail !== undefined ? tail : logsTail;
      const data = await sshApi.getContainerLogs(
        id,
        container.id,
        actualTail === -1 ? -1 : actualTail,
        since || undefined,
        until || undefined,
      );
      setLogs(data.logs);
    } catch (err) {
      if (err instanceof ApiError) setLogs(`Error: ${err.message}`);
    } finally {
      setLogsLoading(false);
    }
  }

  function handleLogsPreset(preset: string) {
    setLogsPreset(preset);
    const now = new Date();
    let since = "";
    let until = "";

    switch (preset) {
      case "1h":
        since = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
        break;
      case "6h":
        since = new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString();
        break;
      case "24h":
        since = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
        break;
      case "7d":
        since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
        break;
      case "custom":
        since = logsSince;
        until = logsUntil;
        break;
      default: // 'all'
        break;
    }

    if (logsContainer) {
      handleViewLogs(logsContainer, since, until);
    }
  }

  // ─── Filtered + Paginated containers ─────────────────────────────────

  const filteredContainers = useMemo(() => {
    let result = containers;

    // Filter by state
    if (filterState !== "all") {
      result = result.filter((c) => c.state === filterState);
    }

    // Search by name or image
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.image.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q),
      );
    }

    return result;
  }, [containers, filterState, search]);

  const totalPages = Math.ceil(filteredContainers.length / ITEMS_PER_PAGE);
  const paginatedContainers = filteredContainers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  // Reset page when filter/search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterState]);

  // Auto-fetch logs when logs settings change (if modal is open)
  useEffect(() => {
    if (!showLogs || !logsContainer || !id) return;
    // Debounce - wait 300ms after last change
    const timer = setTimeout(() => {
      const since = logsPreset === 'custom' ? logsSince : undefined;
      const until = logsPreset === 'custom' ? logsUntil : undefined;
      const tail = logsTail === -1 ? 9999999 : logsTail;
      handleViewLogs(logsContainer, since, until, tail);
    }, 300);
    return () => clearTimeout(timer);
  }, [logsTail, logsPreset, logsSince, logsUntil]);

  // ─── State counts for filter badges ──────────────────────────────────

  const stateCounts = useMemo(() => {
    const counts = {
      all: containers.length,
      running: 0,
      exited: 0,
      paused: 0,
      other: 0,
    };
    containers.forEach((c) => {
      if (c.state === "running") counts.running++;
      else if (c.state === "exited") counts.exited++;
      else if (c.state === "paused") counts.paused++;
      else counts.other++;
    });
    return counts;
  }, [containers]);

  function getStateColor(state: string) {
    switch (state) {
      case "running":
        return "bg-green-500";
      case "exited":
        return "bg-red-500";
      case "paused":
        return "bg-yellow-500";
      default:
        return "bg-gray-400";
    }
  }

  function getStateLabel(state: string) {
    switch (state) {
      case "running":
        return "Running";
      case "exited":
        return "Stopped";
      case "paused":
        return "Paused";
      case "created":
        return "Created";
      case "restarting":
        return "Restarting";
      default:
        return state;
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout title="Server Details">
        <div className="flex items-center justify-center py-12">
          <svg
            className="animate-spin h-8 w-8 text-primary"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        </div>
      </DashboardLayout>
    );
  }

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

        {error && (
          <div className="bg-error/10 border border-error/20 rounded-xl p-4 text-error text-sm">
            {error}
          </div>
        )}

        {/* Server Info Card */}
        {server && (
          <div className="bg-surface-container border border-outline-variant rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-2xl">
                    dns
                  </span>
                </div>
                <div>
                  <h2 className="text-on-surface font-semibold text-lg">
                    {server.name}
                  </h2>
                  <p className="text-on-surface-variant text-sm">
                    {server.username}@{server.host}:{server.port}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-3 h-3 rounded-full ${getStateColor(server.status)}`}
                  />
                  <span className="text-sm text-on-surface-variant capitalize">
                    {server.status}
                  </span>
                </div>
                {server.status !== "connected" && (
                  <button
                    onClick={handleConnect}
                    disabled={isConnecting}
                    className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50"
                  >
                    {isConnecting ? "Connecting..." : "Connect"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* System Info + Disk Usage */}
        {server?.status === "connected" &&
          (systemInfo || diskUsage.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* System Info Card */}
              {systemInfo && (
                <div className="bg-surface-container border border-outline-variant rounded-xl p-5">
                  <h3 className="text-on-surface font-semibold mb-4 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[20px]">
                      info
                    </span>
                    System Info
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant text-sm">
                        Hostname
                      </span>
                      <span className="text-on-surface text-sm font-medium">
                        {systemInfo.hostname}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant text-sm">
                        OS
                      </span>
                      <span className="text-on-surface text-sm font-medium truncate max-w-[200px]">
                        {systemInfo.os}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant text-sm">
                        Uptime
                      </span>
                      <span className="text-on-surface text-sm font-medium">
                        {systemInfo.uptime}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant text-sm">
                        CPU
                      </span>
                      <span className="text-on-surface text-sm font-medium">
                        {systemInfo.cpuCount} cores
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant text-sm">
                        Memory
                      </span>
                      <span className="text-on-surface text-sm font-medium">
                        {systemInfo.memory.used} / {systemInfo.memory.total}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Disk Usage Card */}
              {diskUsage.length > 0 && (
                <div className="bg-surface-container border border-outline-variant rounded-xl p-5">
                  <h3 className="text-on-surface font-semibold mb-4 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[20px]">
                      storage
                    </span>
                    Disk Usage
                  </h3>
                  <div className="space-y-4">
                    {diskUsage.map((disk, idx) => {
                      const percent = parseInt(disk.usePercent) || 0;
                      const barColor =
                        percent > 90
                          ? "bg-red-500"
                          : percent > 70
                            ? "bg-yellow-500"
                            : "bg-green-500";
                      return (
                        <div key={idx}>
                          <div className="flex justify-between items-center mb-1">
                            <span
                              className="text-on-surface text-sm font-medium truncate max-w-[150px]"
                              title={disk.mounted}
                            >
                              {disk.mounted}
                            </span>
                            <span className="text-on-surface-variant text-xs">
                              {disk.used} / {disk.size} ({disk.usePercent})
                            </span>
                          </div>
                          <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                            <div
                              className={`h-full ${barColor} transition-all duration-500 rounded-full`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <div className="flex justify-between mt-1">
                            <span className="text-on-surface-variant text-[10px]">
                              {disk.filesystem}
                            </span>
                            <span className="text-on-surface-variant text-[10px]">
                              Available: {disk.available}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

        {/* Containers */}
        {server?.status === "connected" && (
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
                onClick={() => id && loadContainers(id)}
                className="flex items-center gap-1 text-sm text-primary hover:underline"
              >
                <span className="material-symbols-outlined text-[16px]">
                  refresh
                </span>
                Refresh
              </button>
            </div>

            {/* Search + Filter Bar */}
            {containers.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                {/* Search */}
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

                {/* State Filter */}
                <div className="flex gap-1 p-1 bg-surface-container rounded-lg border border-outline-variant">
                  {(["all", "running", "exited", "paused"] as const).map(
                    (state) => (
                      <button
                        key={state}
                        onClick={() => setFilterState(state)}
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
                            : getStateLabel(state)}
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
                    ),
                  )}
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
                  <div
                    key={container.id}
                    className="bg-surface-container border border-outline-variant rounded-xl p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-3 h-3 rounded-full ${getStateColor(container.state)}`}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-on-surface font-medium">
                              {container.name}
                            </h4>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                container.state === "running"
                                  ? "bg-green-500/10 text-green-500"
                                  : container.state === "exited"
                                    ? "bg-red-500/10 text-red-500"
                                    : "bg-gray-500/10 text-gray-500"
                              }`}
                            >
                              {getStateLabel(container.state)}
                            </span>
                          </div>
                          <p className="text-on-surface-variant text-xs mt-0.5">
                            {container.image}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {container.ports && (
                          <span className="text-xs text-on-surface-variant bg-surface-container-highest px-2 py-1 rounded hidden md:inline">
                            {container.ports}
                          </span>
                        )}

                        {/* Action buttons */}
                        <div
                          className="flex gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {container.state === "running" ? (
                            <>
                              <button
                                onClick={() =>
                                  handleContainerAction("stop", container.id)
                                }
                                disabled={actionLoading !== null}
                                className={`p-1.5 rounded transition-all ${
                                  actionLoading !== null
                                    ? "opacity-20 cursor-not-allowed pointer-events-none"
                                    : "text-yellow-500 hover:bg-yellow-500/10"
                                }`}
                                title="Stop"
                              >
                                {actionLoading === `stop-${container.id}` ? (
                                  <svg
                                    className="animate-spin text-[18px]"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                  >
                                    <circle
                                      className="opacity-25"
                                      cx="12"
                                      cy="12"
                                      r="10"
                                      stroke="currentColor"
                                      strokeWidth="4"
                                    />
                                    <path
                                      className="opacity-75"
                                      fill="currentColor"
                                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                    />
                                  </svg>
                                ) : (
                                  <span className="material-symbols-outlined text-[18px]">
                                    stop
                                  </span>
                                )}
                              </button>
                              <button
                                onClick={() =>
                                  handleContainerAction("restart", container.id)
                                }
                                disabled={actionLoading !== null}
                                className={`p-1.5 rounded transition-all ${
                                  actionLoading !== null
                                    ? "opacity-20 cursor-not-allowed pointer-events-none"
                                    : "text-blue-500 hover:bg-blue-500/10"
                                }`}
                                title="Restart"
                              >
                                {actionLoading === `restart-${container.id}` ? (
                                  <svg
                                    className="animate-spin text-[18px]"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                  >
                                    <circle
                                      className="opacity-25"
                                      cx="12"
                                      cy="12"
                                      r="10"
                                      stroke="currentColor"
                                      strokeWidth="4"
                                    />
                                    <path
                                      className="opacity-75"
                                      fill="currentColor"
                                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                    />
                                  </svg>
                                ) : (
                                  <span className="material-symbols-outlined text-[18px]">
                                    restart_alt
                                  </span>
                                )}
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() =>
                                handleContainerAction("start", container.id)
                              }
                              disabled={actionLoading !== null}
                              className={`p-1.5 rounded transition-all ${
                                actionLoading !== null
                                  ? "opacity-20 cursor-not-allowed pointer-events-none"
                                  : "text-green-500 hover:bg-green-500/10"
                              }`}
                              title="Start"
                            >
                              {actionLoading === `start-${container.id}` ? (
                                <svg
                                  className="animate-spin text-[18px]"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                >
                                  <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                  />
                                  <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                  />
                                </svg>
                              ) : (
                                <span className="material-symbols-outlined text-[18px]">
                                  play_arrow
                                </span>
                              )}
                            </button>
                          )}
                          <button
                            onClick={() => handleViewLogs(container)}
                            disabled={actionLoading !== null}
                            className={`p-1.5 rounded transition-all ${
                              actionLoading !== null
                                ? "opacity-20 cursor-not-allowed pointer-events-none"
                                : "text-on-surface-variant hover:bg-on-surface/10"
                            }`}
                            title="View Logs"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              terminal
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-2">
                      <p className="text-xs text-on-surface-variant/60">
                        {container.status}
                      </p>
                      {actionLoading &&
                        actionLoading.endsWith(`-${container.id}`) && (
                          <span className="text-xs text-primary flex items-center gap-1">
                            <svg
                              className="animate-spin h-3 w-3"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              />
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              />
                            </svg>
                            {actionLoading.startsWith("start") && "Starting..."}
                            {actionLoading.startsWith("stop") && "Stopping..."}
                            {actionLoading.startsWith("restart") &&
                              "Restarting..."}
                          </span>
                        )}
                    </div>
                  </div>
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
                    filteredContainers.length,
                  )}{" "}
                  of {filteredContainers.length}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    className="px-3 py-1.5 text-sm rounded-lg border border-outline-variant text-on-surface
                               hover:bg-on-surface/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  {/* Page numbers */}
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
                    className="px-3 py-1.5 text-sm rounded-lg border border-outline-variant text-on-surface
                               hover:bg-on-surface/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Not connected state */}
        {server && server.status !== "connected" && (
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
              disabled={isConnecting}
              className="px-6 py-2.5 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {isConnecting ? "Connecting..." : "Connect to Server"}
            </button>
          </div>
        )}

        {/* Logs Modal */}
        {showLogs && logsContainer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setShowLogs(false)}
            />
            <div className="relative bg-surface-container rounded-2xl shadow-xl w-full max-w-5xl max-h-[85vh] flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-outline-variant">
                <div>
                  <h2 className="text-lg font-semibold text-on-surface">
                    Container Logs
                  </h2>
                  <p className="text-sm text-on-surface-variant">
                    {logsContainer.name}
                  </p>
                </div>
                <button
                  onClick={() => setShowLogs(false)}
                  className="p-1 rounded-full hover:bg-on-surface/10"
                >
                  <span className="material-symbols-outlined text-on-surface-variant">
                    close
                  </span>
                </button>
              </div>

              {/* Time Range Controls */}
              <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low">
                <div className="flex flex-col sm:flex-row gap-3">
                  {/* Preset buttons */}
                  <div className="flex gap-1 flex-wrap">
                    {[
                      { key: "all", label: "All" },
                      { key: "1h", label: "1 Hour" },
                      { key: "6h", label: "6 Hours" },
                      { key: "24h", label: "24 Hours" },
                      { key: "7d", label: "7 Days" },
                      { key: "custom", label: "Custom" },
                    ].map((preset) => (
                      <button
                        key={preset.key}
                        onClick={() => handleLogsPreset(preset.key)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                          logsPreset === preset.key
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container text-on-surface-variant hover:bg-on-surface/5"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Custom date range */}
                  {logsPreset === "custom" && (
                    <div className="flex items-center gap-2">
                      <input
                        type="datetime-local"
                        value={logsSince}
                        onChange={(e) => setLogsSince(e.target.value)}
                        className="h-8 px-2 bg-surface-container border border-outline-variant rounded-lg text-xs text-on-surface focus:border-primary outline-none"
                        placeholder="From"
                      />
                      <span className="text-on-surface-variant text-xs">
                        to
                      </span>
                      <input
                        type="datetime-local"
                        value={logsUntil}
                        onChange={(e) => setLogsUntil(e.target.value)}
                        className="h-8 px-2 bg-surface-container border border-outline-variant rounded-lg text-xs text-on-surface focus:border-primary outline-none"
                        placeholder="To"
                      />
                      <button
                        onClick={() => handleLogsPreset("custom")}
                        className="h-8 px-3 bg-primary text-on-primary rounded-lg text-xs font-medium hover:opacity-90"
                      >
                        Apply
                      </button>
                    </div>
                  )}

                  {/* Tail lines */}
                  <div className="flex items-center gap-2 sm:ml-auto">
                    <label className="text-xs text-on-surface-variant">
                      Lines:
                    </label>
                    <select
                      value={logsTail === -1 ? 'all' : logsTail}
                      onChange={(e) => setLogsTail(e.target.value === 'all' ? -1 : parseInt(e.target.value))}
                      className="h-8 px-2 bg-surface-container border border-outline-variant rounded-lg text-xs text-on-surface focus:border-primary outline-none"
                    >
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                      <option value={200}>200</option>
                      <option value={500}>500</option>
                      <option value={1000}>1,000</option>
                      <option value={2000}>2,000</option>
                      <option value={5000}>5,000</option>
                      <option value="all">All</option>
                    </select>
                    {logsTail === -1 && (
                      <span className="text-[10px] text-yellow-500">⚠️ May be slow</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Logs Content */}
              <div className="flex-1 overflow-auto p-4">
                {logsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <svg
                      className="animate-spin h-6 w-6 text-primary"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                  </div>
                ) : (
                  <pre className="bg-surface-container-highest rounded-lg p-4 text-on-surface text-xs font-mono overflow-x-auto whitespace-pre-wrap min-h-[200px]">
                    {logs || "No logs available"}
                  </pre>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
