import { useState } from "react";
import {
  useSources,
  useJobConfigs,
  useCreateJobConfig,
  useUpdateJobConfig,
  useDeleteJobConfig,
  useToggleJobConfig,
  useSyncDestination,
} from "../hooks/useFileSync";
import { JobConfig, SyncResult } from "../../../services/filesyncApi";
import SyncResultModal from "./SyncResultModal";

function getStatusIcon(status: string | null) {
  if (!status)
    return { icon: "schedule", color: "text-gray-400", bg: "bg-gray-500/10" };
  switch (status) {
    case "completed":
      return { icon: "check_circle", color: "text-green-500", bg: "bg-green-500/10" };
    case "failed":
      return { icon: "error", color: "text-red-500", bg: "bg-red-500/10" };
    case "partial":
      return { icon: "warning", color: "text-yellow-500", bg: "bg-yellow-500/10" };
    case "running":
      return { icon: "sync", color: "text-blue-500", bg: "bg-blue-500/10" };
    default:
      return { icon: "schedule", color: "text-gray-400", bg: "bg-gray-500/10" };
  }
}

function getStatusLabel(status: string | null) {
  switch (status) {
    case "completed": return "Thành công";
    case "failed": return "Thất bại";
    case "partial": return "Một phần";
    case "running": return "Đang chạy";
    default: return "Chưa chạy";
  }
}

export default function JobsConfigTab() {
  const sourcesQuery = useSources();
  const jobConfigsQuery = useJobConfigs();
  const createMutation = useCreateJobConfig();
  const updateMutation = useUpdateJobConfig();
  const deleteMutation = useDeleteJobConfig();
  const toggleMutation = useToggleJobConfig();
  const syncMutation = useSyncDestination();

  const sources = sourcesQuery.data ?? [];
  const jobConfigs = jobConfigsQuery.data ?? [];

  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState<JobConfig | null>(null);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobConfig | null>(null);

  const [form, setForm] = useState({
    name: "",
    source_id: "",
    source_path: "/",
    dest_id: "",
    dest_path: "/",
    file_types: ["*"],
    delete_after_sync: false,
    conflict_strategy: "skip" as "skip" | "overwrite" | "rename",
  });

  function openCreate() {
    setEditingJob(null);
    setForm({
      name: "",
      source_id: sources[0]?.id || "",
      source_path: "/",
      dest_id: sources[1]?.id || sources[0]?.id || "",
      dest_path: "/",
      file_types: ["*"],
      delete_after_sync: false,
      conflict_strategy: "skip",
    });
    setShowForm(true);
  }

  function openEdit(job: JobConfig) {
    setEditingJob(job);
    setForm({
      name: job.name,
      source_id: job.source_id,
      source_path: job.source_path,
      dest_id: job.dest_id,
      dest_path: job.dest_path,
      file_types: job.file_types,
      delete_after_sync: job.delete_after_sync,
      conflict_strategy: job.conflict_strategy,
    });
    setShowForm(true);
  }

  function handleSave() {
    if (editingJob) {
      updateMutation.mutate(
        { id: editingJob.id, data: form },
        { onSuccess: () => setShowForm(false) }
      );
    } else {
      createMutation.mutate(form, { onSuccess: () => setShowForm(false) });
    }
  }

  const [syncingJobId, setSyncingJobId] = useState<string | null>(null);

  function handleSync(jobId: string) {
    setSyncingJobId(jobId);
    syncMutation.mutate(jobId, {
      onSuccess: (res) => {
        setSyncResult(res);
        jobConfigsQuery.refetch();
        setSyncingJobId(null);
      },
      onError: () => {
        setSyncingJobId(null);
      },
    });
  }

  function toggleFileType(type: string) {
    setForm((prev) => {
      const types = prev.file_types.includes(type)
        ? prev.file_types.filter((t) => t !== type)
        : [...prev.file_types, type];
      return { ...prev, file_types: types.length > 0 ? types : ["*"] };
    });
  }

  const getSourceName = (id: string) =>
    sources.find((s) => s.id === id)?.name || "N/A";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-on-surface-variant text-sm">
          Quản lý các công việc đồng bộ file
        </p>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Thêm công việc
        </button>
      </div>

      {jobConfigsQuery.isPending ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : jobConfigs.length === 0 ? (
        <div className="text-center py-12 bg-surface-container rounded-xl">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant">
            schedule
          </span>
          <h3 className="mt-4 text-on-surface font-medium">
            Chưa có công việc nào
          </h3>
          <p className="mt-2 text-on-surface-variant text-sm">
            Tạo công việc đồng bộ file đầu tiên
          </p>
          <button
            onClick={openCreate}
            className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
          >
            Thêm công việc
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {jobConfigs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              sourceName={getSourceName(job.source_id)}
              destName={getSourceName(job.dest_id)}
              onEdit={() => openEdit(job)}
              onDelete={() => {
                if (confirm("Xóa công việc này?")) deleteMutation.mutate(job.id);
              }}
              onToggle={() => toggleMutation.mutate(job.id)}
              onSync={() => handleSync(job.id)}
              onViewLogs={() => setSelectedJob(job)}
              isSyncing={syncingJobId === job.id}
            />
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-on-surface text-lg font-semibold mb-4">
                {editingJob ? "Sửa công việc" : "Thêm công việc"}
              </h3>
              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-on-surface-variant">Tên</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="VD: Backup daily"
                    className="bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-on-surface-variant">Nguồn (Source)</label>
                  <select
                    value={form.source_id}
                    onChange={(e) => setForm({ ...form, source_id: e.target.value })}
                    className="bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="">Chọn nguồn</option>
                    {sources.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.type.toUpperCase()})</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-on-surface-variant">Đường dẫn nguồn</label>
                  <input
                    type="text"
                    value={form.source_path}
                    onChange={(e) => setForm({ ...form, source_path: e.target.value })}
                    placeholder="/backups/daily"
                    className="bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface font-mono focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-on-surface-variant">Máy đích (Destination)</label>
                  <select
                    value={form.dest_id}
                    onChange={(e) => setForm({ ...form, dest_id: e.target.value })}
                    className="bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="">Chọn máy đích</option>
                    {sources.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.type.toUpperCase()})</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-on-surface-variant">Đường dẫn đích</label>
                  <input
                    type="text"
                    value={form.dest_path}
                    onChange={(e) => setForm({ ...form, dest_path: e.target.value })}
                    placeholder="/upload"
                    className="bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface font-mono focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-on-surface-variant">Kiểu file</label>
                  <div className="flex flex-wrap gap-2">
                    {["*", ".sql", ".dump", ".gz", ".log", ".bak", ".txt", ".csv", ".doc", ".docx", ".pdf", ".xls", ".xlsx", ".ppt", ".pptx", ".zip", ".rar", ".7z", ".json", ".xml", ".html"].map((type) => (
                      <button
                        key={type}
                        onClick={() => toggleFileType(type)}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                          form.file_types.includes(type)
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container-highest text-on-surface-variant hover:text-on-surface"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-on-surface-variant">Chiến lược khi trùng tên</label>
                  <select
                    value={form.conflict_strategy}
                    onChange={(e) => setForm({ ...form, conflict_strategy: e.target.value as any })}
                    className="bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="skip">Bỏ qua (giữ file cũ)</option>
                    <option value="overwrite">Ghi đè (thay file cũ)</option>
                    <option value="rename">Đổi tên (giữ cả 2)</option>
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <label className="text-sm font-medium text-on-surface-variant">Xóa file nguồn sau khi đồng bộ</label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, delete_after_sync: !form.delete_after_sync })}
                    className={`w-10 h-5 rounded-full transition-colors ${form.delete_after_sync ? "bg-red-500" : "bg-surface-container-highest"}`}
                  >
                    <div className={`w-4 h-4 rounded-full bg-white transition-transform ${form.delete_after_sync ? "translate-x-5" : "translate-x-0.5"}`} />
                  </button>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowForm(false)} className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors">
                  Hủy
                </button>
                <button
                  onClick={handleSave}
                  disabled={createMutation.isPending || updateMutation.isPending || !form.name || !form.source_id || !form.dest_id}
                  className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
                >
                  {createMutation.isPending || updateMutation.isPending ? "Đang lưu..." : editingJob ? "Cập nhật" : "Tạo"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sync Result Modal */}
      {syncResult && (
        <SyncResultModal result={syncResult} onClose={() => setSyncResult(null)} />
      )}

      {/* Job Detail Modal */}
      {selectedJob && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-on-surface text-lg font-semibold">Chi tiết công việc</h3>
                <button onClick={() => setSelectedJob(null)} className="text-on-surface-variant hover:text-on-surface">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <div className={`p-4 rounded-lg mb-4 ${
                selectedJob.last_status === "completed" ? "bg-green-500/10" : selectedJob.last_status === "failed" ? "bg-red-500/10" : "bg-gray-500/10"
              }`}>
                <div className="flex items-center gap-2">
                  <span className={`material-symbols-outlined ${
                    selectedJob.last_status === "completed" ? "text-green-500" : selectedJob.last_status === "failed" ? "text-red-500" : "text-gray-400"
                  }`}>
                    {selectedJob.last_status === "completed" ? "check_circle" : selectedJob.last_status === "failed" ? "error" : "schedule"}
                  </span>
                  <span className="text-on-surface font-medium">
                    {selectedJob.last_status === "completed" ? "Thành công" : selectedJob.last_status === "failed" ? "Thất bại" : "Chưa chạy"}
                  </span>
                </div>
              </div>
              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Lần chạy cuối</span>
                  <span>{selectedJob.last_run_at ? new Date(selectedJob.last_run_at).toLocaleString() : "Chưa chạy"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Nguồn</span>
                  <span>{getSourceName(selectedJob.source_id)} → {selectedJob.source_path}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Đích</span>
                  <span>{getSourceName(selectedJob.dest_id)} → {selectedJob.dest_path}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Kiểu file</span>
                  <span>{selectedJob.file_types.join(", ")}</span>
                </div>
              </div>

              {/* Logs */}
              {selectedJob.last_logs && selectedJob.last_logs.length > 0 && (
                <div>
                  <p className="text-on-surface-variant text-xs mb-2">Nhật ký đồng bộ:</p>
                  <pre className="bg-surface-container-highest rounded-lg p-3 max-h-60 overflow-y-auto text-xs font-mono text-on-surface">
                    {selectedJob.last_logs.join("\n")}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function JobCard({ job, sourceName, destName, onEdit, onDelete, onToggle, onSync, onViewLogs, isSyncing }: {
  job: JobConfig;
  sourceName: string;
  destName: string;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
  onSync: () => void;
  onViewLogs: () => void;
  isSyncing: boolean;
}) {
  return (
    <div className="bg-surface-container border border-outline-variant rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-500 flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-[20px]">sync</span>
          </div>
          <div>
            <h3 className="text-on-surface font-medium">{job.name}</h3>
            <p className="text-on-surface-variant text-xs">
              {sourceName} → {destName}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Status icon */}
          {(() => {
            const statusInfo = getStatusIcon(job.last_status);
            return (
              <button
                onClick={onViewLogs}
                className={`p-1.5 rounded-full ${statusInfo.bg} hover:opacity-80`}
                title={`${getStatusLabel(job.last_status)} - Click xem chi tiết`}
              >
                <span className={`material-symbols-outlined text-[18px] ${statusInfo.color}`}>
                  {statusInfo.icon}
                </span>
              </button>
            );
          })()}
          {/* Sync button */}
          <button
            onClick={onSync}
            disabled={isSyncing}
            className="px-3 py-1.5 text-sm bg-primary/10 text-primary rounded-lg hover:bg-primary/20 disabled:opacity-50 flex items-center gap-1"
          >
            {isSyncing ? (
              <>
                <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Đang đồng bộ...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                Đồng bộ
              </>
            )}
          </button>
          {/* Toggle */}
          <button
            onClick={onToggle}
            className={`w-10 h-5 rounded-full transition-colors ${job.is_active ? "bg-primary" : "bg-surface-container-highest"}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white transition-transform ${job.is_active ? "translate-x-5" : "translate-x-0.5"}`} />
          </button>
          {/* Edit */}
          <button onClick={onEdit} className="p-1.5 text-on-surface-variant hover:text-primary rounded transition-colors">
            <span className="material-symbols-outlined text-[18px]">edit</span>
          </button>
          {/* Delete */}
          <button onClick={onDelete} className="p-1.5 text-on-surface-variant hover:text-error rounded transition-colors">
            <span className="material-symbols-outlined text-[18px]">delete</span>
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-4 text-sm">
        <div>
          <span className="text-on-surface-variant text-xs">Nguồn</span>
          <p className="text-on-surface">{job.source_path}</p>
        </div>
        <div>
          <span className="text-on-surface-variant text-xs">Đích</span>
          <p className="text-on-surface">{job.dest_path}</p>
        </div>
        <div>
          <span className="text-on-surface-variant text-xs">Kiểu file</span>
          <p className="text-on-surface">{job.file_types.join(", ")}</p>
        </div>
        <div>
          <span className="text-on-surface-variant text-xs">Trùng tên</span>
          <p className="text-on-surface">
            {job.conflict_strategy === "skip" ? "Bỏ qua" : job.conflict_strategy === "overwrite" ? "Ghi đè" : "Đổi tên"}
          </p>
        </div>
      </div>
      {job.delete_after_sync && (
        <div className="mt-2 text-xs text-red-500 flex items-center gap-1">
          <span className="material-symbols-outlined text-[14px]">delete</span>
          Xóa file nguồn sau khi sync
        </div>
      )}
    </div>
  );
}
