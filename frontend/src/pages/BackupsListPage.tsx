import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  backupsApi,
  Backup,
  formatFileSize,
  formatTimestamp,
} from "../services/backupsApi";
import { connectionsApi, Connection } from "../services/connectionsApi";
import {
  schedulesApi,
  Schedule,
  PaginatedSchedules,
  CRON_PRESETS,
  describeCron,
  formatNextRun,
} from "../services/schedulesApi";
import { ApiError } from "../services/api";
import DashboardLayout from "../components/DashboardLayout";

const STATUS_MAP: Record<
  string,
  { label: string; color: string; dotColor: string }
> = {
  pending: {
    label: "Pending",
    color: "text-on-surface-variant",
    dotColor: "bg-on-surface-variant",
  },
  dumping: { label: "Dumping", color: "text-primary", dotColor: "bg-primary" },
  compressing: {
    label: "Compressing",
    color: "text-primary",
    dotColor: "bg-primary",
  },
  uploading: {
    label: "Uploading",
    color: "text-primary",
    dotColor: "bg-primary",
  },
  completed: {
    label: "Success",
    color: "text-green-500",
    dotColor: "bg-green-500",
  },
  failed: { label: "Failed", color: "text-error", dotColor: "bg-error" },
  cancelled: {
    label: "Cancelled",
    color: "text-on-surface-variant",
    dotColor: "bg-on-surface-variant",
  },
};

const STATUS_COLORS: Record<string, { text: string; bg: string }> = {
  completed: { text: "text-green-500", bg: "bg-green-500/10" },
  failed: { text: "text-error", bg: "bg-error/10" },
  skipped: { text: "text-on-surface-variant", bg: "bg-on-surface-variant/10" },
};

type TabType = "backup" | "schedule";

export default function BackupsListPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>("backup");
  const [connections, setConnections] = useState<Connection[]>([]);
  const [selectedConnection, setSelectedConnection] =
    useState<Connection | null>(null);
  const [backups, setBackups] = useState<Backup[]>([]);
  const [backupPage, setBackupPage] = useState(1);
  const [backupLimit] = useState(10);
  const [hasMoreBackups, setHasMoreBackups] = useState(false);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [scheduleTotal, setScheduleTotal] = useState(0);
  const [schedulePage, setSchedulePage] = useState(1);
  const [schedulePageSize] = useState(3);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    connectionId: "",
    name: "",
    cronExpression: "0 2 * * *",
    maxBackups: 7,
  });

  useEffect(() => {
    loadData(1, 1);
  }, []);

  async function loadData(page = 1, schedulePageNumber = 1) {
    try {
      const [connRes, backupRes, scheduleRes] = await Promise.all([
        connectionsApi.getAll(),
        backupsApi.getAll(page, backupLimit),
        schedulesApi.getAll(schedulePageNumber, schedulePageSize),
      ]);
      setConnections(connRes);
      setBackups(backupRes);
      setHasMoreBackups(backupRes.length === backupLimit);
      setBackupPage(page);

      setSchedules((scheduleRes as PaginatedSchedules).items);
      setScheduleTotal((scheduleRes as PaginatedSchedules).total);
      setSchedulePage((scheduleRes as PaginatedSchedules).page);

      if (connRes.length > 0) {
        setSelectedConnection((prev) =>
          prev && connRes.some((item) => item.id === prev.id)
            ? prev
            : connRes[0],
        );
        setCreateForm((prev) => ({
          ...prev,
          connectionId: prev.connectionId || connRes[0].id,
        }));
      } else {
        setSelectedConnection(null);
      }
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStartBackup() {
    if (!selectedConnection) return;
    setIsStarting(true);
    try {
      const res = await backupsApi.create(selectedConnection.id);
      navigate(`/backups/${res.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to start backup",
      );
    } finally {
      setIsStarting(false);
    }
  }

  async function handleCreateSchedule() {
    if (!createForm.connectionId || !createForm.name) return;
    setIsCreating(true);
    try {
      await schedulesApi.create(createForm);
      setCreateForm({
        connectionId: selectedConnection?.id || "",
        name: "",
        cronExpression: "0 2 * * *",
        maxBackups: 7,
      });
      await loadData();
      setActiveTab("schedule");
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    } finally {
      setIsCreating(false);
    }
  }

  async function handleToggleSchedule(id: string) {
    try {
      await schedulesApi.toggle(id);
      await loadData();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  }

  async function handleDeleteSchedule(id: string) {
    if (!confirm("Delete this schedule?")) return;
    try {
      await schedulesApi.delete(id);
      await loadData();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  }

  const selectedConnectionSummary = useMemo(() => {
    if (!selectedConnection) return null;
    return {
      typeLabel:
        selectedConnection.type.charAt(0).toUpperCase() +
        selectedConnection.type.slice(1),
      hostLabel: `${selectedConnection.host}:${selectedConnection.port}`,
    };
  }, [selectedConnection]);
  const totalSchedulePages = Math.max(
    1,
    Math.ceil(scheduleTotal / schedulePageSize),
  );
  const currentSchedulePage = Math.min(schedulePage, totalSchedulePages);

  async function goToSchedulePage(pageNumber: number) {
    await loadData(backupPage, pageNumber);
  }

  const backupRangeStart = (backupPage - 1) * backupLimit + 1;
  const backupRangeEnd = backupRangeStart + backups.length - 1;
  if (isLoading) {
    return (
      <DashboardLayout title="Backups">
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50">
            <circle
              className="path"
              cx="25"
              cy="25"
              fill="none"
              r="20"
              stroke-width="5"
            />
          </svg>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Backups">
      <div className="w-full min-h-[calc(100vh-6rem)] space-y-6 px-2 sm:px-4 lg:px-6">
        <div className="flex flex-col gap-2">
          <p className="text-on-surface-variant text-sm max-w-3xl">
            Run an immediate backup or configure automated schedules in one
            place.
          </p>
          <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-1 w-fit">
            <button
              onClick={() => setActiveTab("backup")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === "backup" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"}`}
            >
              Immediate Backup
            </button>
            <button
              onClick={() => setActiveTab("schedule")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === "schedule" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"}`}
            >
              Schedule
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
            {error}
          </div>
        )}

        {activeTab === "backup" ? (
          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 min-h-[320px] max-w-full">
              <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">
                Create Immediate Backup
              </h2>
              {connections.length === 0 ? (
                <div className="rounded-lg border border-dashed border-outline-variant p-8 text-center">
                  <p className="text-on-surface-variant mb-4">
                    No database connections yet.
                  </p>
                  <Link
                    to="/connections"
                    className="text-primary hover:underline"
                  >
                    Add a connection
                  </Link>
                </div>
              ) : (
                <>
                  <label className="block text-sm font-medium text-on-surface-variant mb-2">
                    Select Database
                  </label>
                  <select
                    value={selectedConnection?.id || ""}
                    onChange={(e) =>
                      setSelectedConnection(
                        connections.find(
                          (item) => item.id === e.target.value,
                        ) || null,
                      )
                    }
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                  >
                    {connections.map((connection) => (
                      <option key={connection.id} value={connection.id}>
                        {connection.name} ({connection.type})
                      </option>
                    ))}
                  </select>

                  {selectedConnection && (
                    <div className="mt-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-on-surface-variant">
                          Database info
                        </span>
                        <span
                          className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium ${selectedConnection.status === "connected" ? "bg-green-500/10 text-green-500" : "bg-error/10 text-error"}`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${selectedConnection.status === "connected" ? "bg-green-500" : "bg-error"}`}
                          />
                          {selectedConnection.status}
                        </span>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                          <p className="text-[11px] uppercase tracking-widest text-on-surface-variant">
                            Type
                          </p>
                          <p className="mt-1 text-sm text-on-surface">
                            {selectedConnectionSummary?.typeLabel}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] uppercase tracking-widest text-on-surface-variant">
                            Host
                          </p>
                          <p className="mt-1 text-sm text-on-surface font-mono truncate">
                            {selectedConnectionSummary?.hostLabel}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] uppercase tracking-widest text-on-surface-variant">
                            Database
                          </p>
                          <p className="mt-1 text-sm text-on-surface truncate">
                            {selectedConnection.databaseName}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={handleStartBackup}
                      disabled={
                        isStarting ||
                        !selectedConnection ||
                        selectedConnection.status !== "connected"
                      }
                      className="bg-primary text-on-primary px-5 py-2.5 rounded-lg font-headline-sm flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        play_arrow
                      </span>
                      {isStarting ? "Starting..." : "Start Backup"}
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
              <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">
                Scheduled Backups
              </h2>
              <p className="text-sm text-on-surface-variant mb-4">
                Switch to the Schedule tab to create recurring backups for this
                connection.
              </p>
              <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                <p className="text-[11px] uppercase tracking-widest text-on-surface-variant">
                  Next up
                </p>
                <p className="mt-2 text-sm text-on-surface">
                  {schedules.length > 0
                    ? `${schedules.filter((item) => item.isActive).length} active schedules`
                    : "No schedules configured yet"}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between mb-6">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Configure Schedule
                </h2>
                <p className="text-sm text-on-surface-variant">
                  Set recurring backup jobs for a selected connection.
                </p>
              </div>
              <button
                onClick={() => setActiveTab("backup")}
                className="text-sm text-primary hover:underline"
              >
                Back to backup
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_0.95fr]">
              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface-variant">
                    Connection
                  </label>
                  <select
                    value={createForm.connectionId}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        connectionId: e.target.value,
                      })
                    }
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                  >
                    <option value="">Select connection</option>
                    {connections.map((connection) => (
                      <option key={connection.id} value={connection.id}>
                        {connection.name} ({connection.type})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface-variant">
                    Schedule Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Daily Backup"
                    value={createForm.name}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, name: e.target.value })
                    }
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface-variant">
                    Frequency
                  </label>
                  <select
                    value={createForm.cronExpression}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        cronExpression: e.target.value,
                      })
                    }
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                  >
                    {CRON_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-sm text-on-surface-variant">
                    {describeCron(createForm.cronExpression)}
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface-variant">
                    Max Backups
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={createForm.maxBackups}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        maxBackups: parseInt(e.target.value) || 7,
                      })
                    }
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={handleCreateSchedule}
                    disabled={
                      isCreating || !createForm.connectionId || !createForm.name
                    }
                    className="bg-primary text-on-primary px-5 py-2.5 rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
                  >
                    {isCreating ? "Creating..." : "Create Schedule"}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">
                    Existing Schedules
                  </h3>
                  <span className="text-sm text-on-surface-variant">
                    {scheduleTotal} total
                  </span>
                </div>

                {schedules.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-outline-variant p-8 text-center text-sm text-on-surface-variant">
                    No schedules yet. Create the first recurring backup.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {schedules.map((schedule) => (
                      <div
                        key={schedule.id}
                        className="rounded-lg border border-outline-variant p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-on-surface">
                              {schedule.name}
                            </p>
                            <p className="text-sm text-on-surface-variant">
                              {schedule.connectionName} •{" "}
                              {describeCron(schedule.cronExpression)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleSchedule(schedule.id)}
                              className={`h-6 w-10 rounded-full transition-colors relative ${schedule.isActive ? "bg-primary" : "bg-surface-container-highest"}`}
                            >
                              <div
                                className={`h-4 w-4 rounded-full bg-white absolute top-1 transition-transform ${schedule.isActive ? "translate-x-5" : "translate-x-1"}`}
                              />
                            </button>
                            <button
                              onClick={() => handleDeleteSchedule(schedule.id)}
                              className="material-symbols-outlined text-on-surface-variant hover:text-error p-1 rounded transition-colors text-[20px]"
                            >
                              delete
                            </button>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                          <span className="text-on-surface-variant">
                            Next run:
                          </span>
                          <span className="text-on-surface">
                            {formatNextRun(schedule.nextRunAt)}
                          </span>
                          {schedule.lastRunStatus && (
                            <span
                              className={`rounded px-2 py-1 text-[11px] ${STATUS_COLORS[schedule.lastRunStatus]?.bg || "bg-surface-container-highest"} ${STATUS_COLORS[schedule.lastRunStatus]?.text || "text-on-surface-variant"}`}
                            >
                              {schedule.lastRunStatus}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                    {totalSchedulePages > 1 && (
                      <div className="mt-4 flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-highest p-3 text-sm text-on-surface-variant">
                        <button
                          disabled={currentSchedulePage === 1}
                          onClick={() =>
                            goToSchedulePage(currentSchedulePage - 1)
                          }
                          className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 disabled:opacity-40"
                        >
                          Previous
                        </button>
                        <span>
                          Page {currentSchedulePage} of {totalSchedulePages}
                        </span>
                        <button
                          disabled={currentSchedulePage === totalSchedulePages}
                          onClick={() =>
                            goToSchedulePage(currentSchedulePage + 1)
                          }
                          className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden w-full">
          <div className="flex flex-col gap-3 px-6 py-4 border-b border-outline-variant md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                Recent Backups
              </h2>
              <p className="text-sm text-on-surface-variant">
                Latest backup runs from this workspace
              </p>
            </div>
            <span className="text-sm text-on-surface-variant">
              {backups.length} entries
            </span>
          </div>

          {backups.length === 0 ? (
            <div className="text-center py-12 text-on-surface-variant">
              No backups yet
            </div>
          ) : (
            <>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant text-[11px] font-medium uppercase tracking-wider">
                    <th className="text-left px-6 py-3">Timestamp</th>
                    <th className="text-left px-6 py-3">Target</th>
                    <th className="text-left px-6 py-3">Status</th>
                    <th className="text-right px-6 py-3">Size</th>
                  </tr>
                </thead>
                <tbody>
                  {backups.map((backup) => {
                    const statusInfo =
                      STATUS_MAP[backup.status] || STATUS_MAP.pending;
                    return (
                      <tr
                        key={backup.id}
                        onClick={() => navigate(`/backups/${backup.id}`)}
                        className="border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-4 text-on-surface text-sm">
                          {formatTimestamp(backup.createdAt)}
                        </td>
                        <td className="px-6 py-4 text-on-surface text-sm max-w-[150px] truncate">
                          {backup.connectionName}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-2 h-2 rounded-full ${statusInfo.dotColor} ${["pending", "dumping", "compressing", "uploading"].includes(backup.status) ? "animate-pulse" : ""}`}
                            />
                            <span className={`text-sm ${statusInfo.color}`}>
                              {statusInfo.label}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-on-surface text-sm text-right">
                          {backup.fileSize
                            ? formatFileSize(backup.fileSize)
                            : "N/A"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="flex flex-col gap-3 px-6 py-4 border-t border-outline-variant bg-surface-container-highest md:flex-row md:items-center md:justify-between">
                <div className="text-sm text-on-surface-variant">
                  Showing {backupRangeStart}-{backupRangeEnd}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    disabled={backupPage === 1}
                    onClick={() => loadData(Math.max(1, backupPage - 1))}
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    disabled={!hasMoreBackups}
                    onClick={() => loadData(backupPage + 1)}
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
