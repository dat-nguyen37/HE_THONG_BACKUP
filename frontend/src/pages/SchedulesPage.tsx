import { useState, useEffect } from "react";
import {
  PaginatedSchedules,
  schedulesApi,
  Schedule,
  formatNextRun,
  describeCron,
} from "../services/schedulesApi";
import { connectionsApi, Connection } from "../services/connectionsApi";
import { ApiError } from "../services/api";
import DashboardLayout from "../components/DashboardLayout";

const STATUS_COLORS: Record<string, { text: string; bg: string }> = {
  completed: { text: "text-green-500", bg: "bg-green-500/10" },
  failed: { text: "text-error", bg: "bg-error/10" },
  skipped: { text: "text-on-surface-variant", bg: "bg-on-surface-variant/10" },
};

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    connectionId: "",
    name: "",
    cronExpression: "0 2 * * *",
    maxBackups: 7,
  });
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [schedRes, connRes] = await Promise.all([
        schedulesApi.getAll(1, 1000),
        connectionsApi.getAll(),
      ]);
      setSchedules((schedRes as PaginatedSchedules).items);
      setConnections(connRes);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreate() {
    if (!createForm.connectionId || !createForm.name) return;
    setIsCreating(true);
    try {
      await schedulesApi.create(createForm);
      setShowCreate(false);
      setCreateForm({
        connectionId: "",
        name: "",
        cronExpression: "0 2 * * *",
        maxBackups: 7,
      });
      await loadData();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    } finally {
      setIsCreating(false);
    }
  }

  async function handleToggle(id: string) {
    try {
      await schedulesApi.toggle(id);
      await loadData();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this schedule?")) return;
    try {
      await schedulesApi.delete(id);
      await loadData();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout title="Schedules">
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
    <DashboardLayout title="Schedules">
      <div className="flex items-center justify-between mb-6">
        <p className="text-on-surface-variant text-sm">
          {schedules.length} schedules
        </p>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-primary text-on-primary px-4 py-2.5 rounded-lg font-label-md text-label-md flex items-center gap-1.5 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          New Schedule
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
          {error}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-5">
              New Schedule
            </h2>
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
                  {connections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.type})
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
                  placeholder="e.g., Daily Backup"
                  value={createForm.name}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, name: e.target.value })
                  }
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">
                  Schedule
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
                  <option value="0 * * * *">Every hour</option>
                  <option value="0 2 * * *">Every day at 2:00 AM</option>
                  <option value="0 2 * * 0">Every Sunday at 2:00 AM</option>
                  <option value="0 2 1 * *">
                    1st of every month at 2:00 AM
                  </option>
                  <option value="0 2 * * 1-5">Every weekday at 2:00 AM</option>
                </select>
                <p className="text-on-surface-variant text-xs mt-1">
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
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreate(false)}
                className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={
                  isCreating || !createForm.connectionId || !createForm.name
                }
                className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
              >
                {isCreating ? "Creating..." : "Create Schedule"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedules List */}
      {schedules.length === 0 ? (
        <div className="text-center py-20">
          <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">
            schedule
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">
            No schedules yet
          </h2>
          <p className="text-on-surface-variant mb-6">
            Create a schedule to automate your backups.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-lg font-headline-sm active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            New Schedule
          </button>
        </div>
      ) : (
        <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-outline-variant text-on-surface-variant text-[11px] font-medium uppercase tracking-wider">
                <th className="text-left px-6 py-3">Name</th>
                <th className="text-left px-6 py-3">Connection</th>
                <th className="text-left px-6 py-3">Schedule</th>
                <th className="text-left px-6 py-3">Next Run</th>
                <th className="text-left px-6 py-3">Status</th>
                <th className="text-center px-6 py-3">Active</th>
                <th className="text-right px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((schedule) => (
                <tr
                  key={schedule.id}
                  className="border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high transition-colors"
                >
                  <td className="px-6 py-4">
                    <span className="text-on-surface text-sm font-medium">
                      {schedule.name}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant text-sm">
                    {schedule.connectionName}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-on-surface text-sm">
                      {describeCron(schedule.cronExpression)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-on-surface text-sm">
                    {formatNextRun(schedule.nextRunAt)}
                  </td>
                  <td className="px-6 py-4">
                    {schedule.lastRunStatus ? (
                      <span
                        className={`text-[11px] px-2 py-1 rounded ${STATUS_COLORS[schedule.lastRunStatus]?.bg || "bg-surface-container-highest"} ${STATUS_COLORS[schedule.lastRunStatus]?.text || "text-on-surface-variant"}`}
                      >
                        {schedule.lastRunStatus}
                      </span>
                    ) : (
                      <span className="text-on-surface-variant text-sm">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => handleToggle(schedule.id)}
                      className={`w-10 h-6 rounded-full transition-colors relative ${schedule.isActive ? "bg-primary" : "bg-surface-container-highest"}`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${schedule.isActive ? "translate-x-5" : "translate-x-1"}`}
                      />
                    </button>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleDelete(schedule.id)}
                      className="material-symbols-outlined text-on-surface-variant hover:text-error p-1 rounded transition-colors text-[20px]"
                    >
                      delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
