import { useState } from "react";
import { Connection } from "../../../shared/types";
import { PaginatedSchedules } from "../../../services/schedulesApi";
import { CRON_PRESETS } from "../../../services/schedulesApi";
import { describeCron, formatNextRun } from "../../../shared/utils/format";
import {
  useCreateSchedule,
  useToggleSchedule,
  useDeleteSchedule,
} from "../hooks/useBackups";
import { useJobConfigs } from "../../filesync/hooks/useFileSync";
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
  const jobConfigsQuery = useJobConfigs();

  const [scheduleType, setScheduleType] = useState<"db" | "file">("db");
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [cronExpression, setCronExpression] = useState("0 2 * * *");

  const allSchedules = scheduleData?.items ?? [];
  const jobConfigs = jobConfigsQuery.data ?? [];

  // Debug: log schedules data
  console.log('📋 All schedules:', allSchedules.map(s => ({ id: s.id, name: s.name, type: s.type, filesyncJobId: s.filesyncJobId })));

  // Lọc lịch theo type
  const dbSchedules = allSchedules.filter((s) => s.type === "db" || !s.type);
  const fileSchedules = allSchedules.filter((s) => s.type === "file");
  const displaySchedules = scheduleType === "db" ? dbSchedules : fileSchedules;

  function handleCreate() {
    if (!selectedId || !name) return;

    createMutation.mutate(
      {
        connectionId: scheduleType === "db" ? selectedId : undefined,
        filesyncJobId: scheduleType === "file" ? selectedId : undefined,
        type: scheduleType,
        name,
        cronExpression,
      },
      {
        onSuccess: () => {
          setSelectedId("");
          setName("");
          setCronExpression("0 2 * * *");
          onCreated();
        },
      },
    );
  }

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
      <div className="mb-6">
        <h2 className="font-headline-sm text-headline-sm text-on-surface mb-1">
          Lịch chạy tự động
        </h2>
        <p className="text-sm text-on-surface-variant">
          Thiết lập lịch sao lưu DB hoặc đồng bộ file định kỳ.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.95fr]">
        {/* Create Form */}
        <div className="space-y-4">
          {/* Type Selector */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Loại lịch
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setScheduleType("db");
                  setSelectedId("");
                  setName("");
                }}
                className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                  scheduleType === "db"
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-outline-variant text-on-surface-variant hover:bg-surface-container-high"
                }`}
              >
                <span className="material-symbols-outlined text-[16px] mr-1 align-middle">
                  cloud_upload
                </span>
                Sao lưu DB
              </button>
              <button
                onClick={() => {
                  setScheduleType("file");
                  setSelectedId("");
                  setName("");
                }}
                className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                  scheduleType === "file"
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-outline-variant text-on-surface-variant hover:bg-surface-container-high"
                }`}
              >
                <span className="material-symbols-outlined text-[16px] mr-1 align-middle">
                  sync
                </span>
                Đồng bộ file
              </button>
            </div>
          </div>

          {/* Select target */}
          {scheduleType === "db" ? (
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">
                Kết nối database
              </label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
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
          ) : (
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">
                Công việc đồng bộ file
              </label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
              >
                <option value="">Chọn công việc</option>
                {jobConfigs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.name} ({job.source_path} → {job.dest_path})
                  </option>
                ))}
              </select>
              {jobConfigs.length === 0 && (
                <p className="text-xs text-on-surface-variant">
                  Chưa có công việc nào. Tạo trong tab "Sao lưu file".
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Tên lịch
            </label>
            <input
              type="text"
              placeholder={
                scheduleType === "db"
                  ? "VD: Sao lưu hàng ngày"
                  : "VD: Đồng bộ file hàng giờ"
              }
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
              disabled={createMutation.isPending || !selectedId || !name}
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
              {scheduleType === "db" ? "Lịch sao lưu DB" : "Lịch đồng bộ file"}
            </h3>
            <span className="text-sm text-on-surface-variant">
              {displaySchedules.length} lịch
            </span>
          </div>

          {isScheduleFetching ? (
            <div className="animate-pulse space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-20 bg-surface-container-highest rounded-lg"
                />
              ))}
            </div>
          ) : displaySchedules.length === 0 ? (
            <div className="rounded-lg border border-dashed border-outline-variant p-8 text-center text-sm text-on-surface-variant">
              {scheduleType === "db"
                ? "Chưa có lịch sao lưu DB. Tạo lịch mới."
                : "Chưa có lịch đồng bộ file. Tạo lịch mới."}
            </div>
          ) : (
            <div className="space-y-3">
              {displaySchedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className="rounded-lg border border-outline-variant p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`material-symbols-outlined text-[16px] ${scheduleType === "db" ? "text-blue-500" : "text-green-500"}`}
                      >
                        {scheduleType === "db" ? "cloud_upload" : "sync"}
                      </span>
                      <div>
                        <p className="font-medium text-on-surface text-sm">
                          {schedule.name}
                        </p>
                        <p className="text-on-surface-variant text-xs">
                          {schedule.connectionName || schedule.filesyncJobId} •{" "}
                          {describeCron(schedule.cronExpression)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleMutation.mutate(schedule.id)}
                        className={`h-5 w-9 rounded-full transition-colors relative ${schedule.isActive ? "bg-primary" : "bg-surface-container-highest"}`}
                      >
                        <div
                          className={`h-3.5 w-3.5 rounded-full bg-white absolute top-[3px] transition-transform ${schedule.isActive ? "translate-x-[18px]" : "translate-x-[3px]"}`}
                        />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm("Xóa lịch này?"))
                            deleteMutation.mutate(schedule.id);
                        }}
                        className="text-on-surface-variant hover:text-error p-1"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    <span className="text-on-surface-variant">
                      Kế tiếp: {formatNextRun(schedule.nextRunAt)}
                    </span>
                    {schedule.lastRunStatus && (
                      <span
                        className={`rounded px-1.5 py-0.5 ${SCHEDULE_STATUS_COLORS[schedule.lastRunStatus]?.bg || "bg-surface-container-highest"} ${SCHEDULE_STATUS_COLORS[schedule.lastRunStatus]?.text || "text-on-surface-variant"}`}
                      >
                        {schedule.lastRunStatus}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
