import { useState } from "react";
import { Connection } from "../../../shared/types";
import { Schedule, PaginatedSchedules } from "../../../services/schedulesApi";
import { CRON_PRESETS } from "../../../services/schedulesApi";
import { describeCron, formatNextRun } from "../../../shared/utils/format";
import { useCreateSchedule, useToggleSchedule, useDeleteSchedule } from "../hooks/useBackups";
import { SCHEDULE_STATUS_COLORS } from "../constants";

interface Props {
  connections: Connection[];
  scheduleData: PaginatedSchedules | undefined;
  isScheduleFetching: boolean;
  onCreated: () => void;
}

export default function ScheduleTab({
  connections,
  scheduleData,
  isScheduleFetching,
  onCreated,
}: Props) {
  const createMutation = useCreateSchedule();
  const toggleMutation = useToggleSchedule();
  const deleteMutation = useDeleteSchedule();

  const [connectionId, setConnectionId] = useState("");
  const [name, setName] = useState("");
  const [cronExpression, setCronExpression] = useState("0 2 * * *");

  const schedules = scheduleData?.items ?? [];
  const total = scheduleData?.total ?? 0;
  const pageSize = 3;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(scheduleData?.page ?? 1, totalPages);

  function handleCreate() {
    if (!connectionId || !name) return;
    createMutation.mutate(
      { connectionId, name, cronExpression },
      {
        onSuccess: () => {
          setConnectionId("");
          setName("");
          setCronExpression("0 2 * * *");
          onCreated();
        },
      }
    );
  }

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between mb-6">
        <div>
          <h2 className="font-headline-sm text-headline-sm text-on-surface">
            Cấu hình lịch
          </h2>
          <p className="text-sm text-on-surface-variant">
            Thiết lập lịch sao lưu định kỳ cho kết nối đã chọn.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.95fr]">
        {/* Create Form */}
        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Kết nối
            </label>
            <select
              value={connectionId}
              onChange={(e) => setConnectionId(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            >
              <option value="">Chọn kết nối</option>
              {connections.map((conn) => (
                <option key={conn.id} value={conn.id}>
                  {conn.name} ({conn.type})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Tên lịch
            </label>
            <input
              type="text"
              placeholder="VD: Sao lưu hàng ngày"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Tần suất
            </label>
            <select
              value={cronExpression}
              onChange={(e) => setCronExpression(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            >
              {CRON_PRESETS.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
            <p className="text-sm text-on-surface-variant">
              {describeCron(cronExpression)}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleCreate}
              disabled={createMutation.isPending || !connectionId || !name}
              className="bg-primary text-on-primary px-5 py-2.5 rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
            >
              {createMutation.isPending ? "Đang tạo..." : "Tạo lịch"}
            </button>
          </div>
        </div>

        {/* Schedule List */}
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">
              Các lịch hiện có
            </h3>
            <span className="text-sm text-on-surface-variant">{total} tổng</span>
          </div>

          {isScheduleFetching ? (
            <div className="animate-pulse space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-20 bg-surface-container-highest rounded-lg" />
              ))}
            </div>
          ) : schedules.length === 0 ? (
            <div className="rounded-lg border border-dashed border-outline-variant p-8 text-center text-sm text-on-surface-variant">
              Chưa có lịch nào. Tạo lịch sao lưu định kỳ đầu tiên.
            </div>
          ) : (
            <div className="space-y-3">
              {schedules.map((schedule) => (
                <ScheduleItem
                  key={schedule.id}
                  schedule={schedule}
                  onToggle={() => toggleMutation.mutate(schedule.id)}
                  onDelete={() => {
                    if (confirm("Xóa lịch này?"))
                      deleteMutation.mutate(schedule.id);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ScheduleItem({
  schedule,
  onToggle,
  onDelete,
}: {
  schedule: Schedule;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="rounded-lg border border-outline-variant p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-on-surface">{schedule.name}</p>
          <p className="text-sm text-on-surface-variant">
            {schedule.connectionName} • {describeCron(schedule.cronExpression)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onToggle}
            className={`h-6 w-10 rounded-full transition-colors relative ${schedule.isActive ? "bg-primary" : "bg-surface-container-highest"}`}
          >
            <div
              className={`h-4 w-4 rounded-full bg-white absolute top-1 transition-transform ${schedule.isActive ? "translate-x-5" : "translate-x-1"}`}
            />
          </button>
          <button
            onClick={onDelete}
            className="material-symbols-outlined text-on-surface-variant hover:text-error p-1 rounded transition-colors text-[20px]"
          >
            delete
          </button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-on-surface-variant">Lần chạy kế tiếp:</span>
        <span className="text-on-surface">
          {formatNextRun(schedule.nextRunAt)}
        </span>
        {schedule.lastRunStatus && (
          <span
            className={`rounded px-2 py-1 text-[11px] ${SCHEDULE_STATUS_COLORS[schedule.lastRunStatus]?.bg || "bg-surface-container-highest"} ${SCHEDULE_STATUS_COLORS[schedule.lastRunStatus]?.text || "text-on-surface-variant"}`}
          >
            {schedule.lastRunStatus}
          </span>
        )}
      </div>
    </div>
  );
}
