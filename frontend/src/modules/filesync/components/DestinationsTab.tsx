import { useState } from "react";
import {
  Destination,
  DestinationType,
  ConflictStrategy,
  SyncRule,
  SyncResult,
  Job,
} from "../../../services/filesyncApi";
import {
  useDestinations,
  useLatestJobsPerDestination,
  useCreateDestination,
  useUpdateDestination,
  useDeleteDestination,
  useTestDestination,
  useSyncDestination,
  useRules,
  useCreateRule,
  useDeleteRule,
  useJob,
} from "../hooks/useFileSync";
import SyncResultModal from "./SyncResultModal";

function getStatusIcon(job: Job | undefined) {
  if (!job)
    return { icon: "help", color: "text-gray-400", bg: "bg-gray-500/10" };
  switch (job.status) {
    case "completed":
      return {
        icon: "check_circle",
        color: "text-green-500",
        bg: "bg-green-500/10",
      };
    case "failed":
      return { icon: "error", color: "text-red-500", bg: "bg-red-500/10" };
    case "partial":
      return {
        icon: "warning",
        color: "text-yellow-500",
        bg: "bg-yellow-500/10",
      };
    case "running":
      return { icon: "sync", color: "text-blue-500", bg: "bg-blue-500/10" };
    default:
      return { icon: "help", color: "text-gray-400", bg: "bg-gray-500/10" };
  }
}

function getStatusLabel(status: string) {
  switch (status) {
    case "completed":
      return "Thành công";
    case "failed":
      return "Thất bại";
    case "partial":
      return "Một phần";
    case "running":
      return "Đang chạy";
    default:
      return status;
  }
}

export default function DestinationsTab() {
  const destinationsQuery = useDestinations();
  const destinations = destinationsQuery.data ?? [];
  const latestJobsQuery = useLatestJobsPerDestination(destinations);
  const latestJobs = latestJobsQuery.data ?? {};

  const createMutation = useCreateDestination();
  const updateMutation = useUpdateDestination();
  const deleteMutation = useDeleteDestination();
  const testMutation = useTestDestination();
  const syncMutation = useSyncDestination();
  const createRuleMutation = useCreateRule();
  const deleteRuleMutation = useDeleteRule();

  const [showForm, setShowForm] = useState(false);
  const [editingDest, setEditingDest] = useState<Destination | null>(null);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [selectedDest, setSelectedDest] = useState<Destination | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    name: "",
    file_pattern: "*",
    sub_directory: "",
    priority: 0,
  });
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const rulesQuery = useRules(selectedDest?.id || "", showRules && !!selectedDest);
  const jobDetailQuery = useJob(selectedJobId || "", !!selectedJobId);

  const rules = rulesQuery.data ?? [];

  const [form, setForm] = useState({
    name: "",
    type: "sftp" as DestinationType,
    host: "",
    port: 22,
    username: "",
    password: "",
    private_key: "",
    base_path: "/upload",
    conflict_strategy: "skip" as ConflictStrategy,
  });

  function openCreate() {
    setEditingDest(null);
    setForm({
      name: "",
      type: "sftp",
      host: "",
      port: 22,
      username: "",
      password: "",
      private_key: "",
      base_path: "/upload",
      conflict_strategy: "skip",
    });
    setTestResult(null);
    setShowForm(true);
  }

  function openEdit(dest: Destination) {
    setEditingDest(dest);
    setForm({
      name: dest.name,
      type: dest.type,
      host: dest.host,
      port: dest.port,
      username: dest.username,
      password: "",
      private_key: "",
      base_path: dest.base_path,
      conflict_strategy: dest.conflict_strategy,
    });
    setTestResult(null);
    setShowForm(true);
  }

  function handleTest() {
    setTestResult(null);
    testMutation.mutate(form, {
      onSuccess: (res) => setTestResult(res),
      onError: (err) =>
        setTestResult({
          success: false,
          message: err instanceof Error ? err.message : "Test failed",
        }),
    });
  }

  function handleSave() {
    const mutation = editingDest ? updateMutation : createMutation;
    mutation.mutate(
      editingDest ? { id: editingDest.id, data: form } : form,
      {
        onSuccess: () => {
          setShowForm(false);
          setEditingDest(null);
        },
      }
    );
  }

  function handleSync(dest: Destination) {
    syncMutation.mutate(dest.id, {
      onSuccess: (res) => setSyncResult(res),
    });
  }

  function handleViewRules(dest: Destination) {
    setSelectedDest(dest);
    setShowRules(true);
  }

  function handleAddRule() {
    if (!selectedDest) return;
    createRuleMutation.mutate(
      { destinationId: selectedDest.id, data: ruleForm },
      {
        onSuccess: () => {
          setShowRuleForm(false);
          setRuleForm({ name: "", file_pattern: "*", sub_directory: "", priority: 0 });
        },
      }
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-on-surface-variant text-sm">
          Quản lý máy đích đồng bộ
        </p>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Thêm máy đích
        </button>
      </div>

      {destinationsQuery.isPending ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : destinations.length === 0 ? (
        <div className="text-center py-12 bg-surface-container rounded-xl">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant">
            dns
          </span>
          <h3 className="mt-4 text-on-surface font-medium">
            Chưa có máy đích nào
          </h3>
          <p className="mt-2 text-on-surface-variant text-sm">
            Thêm máy đích để bắt đầu đồng bộ
          </p>
          <button
            onClick={openCreate}
            className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
          >
            Thêm máy đích
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {destinations.map((dest) => {
            const latestJob = latestJobs[dest.id];
            const status = getStatusIcon(latestJob);

            return (
            <div
              key={dest.id}
              className="bg-surface-container rounded-xl border border-outline-variant p-4 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-500">
                    <span className="material-symbols-outlined text-white text-[20px]">
                      dns
                    </span>
                  </div>
                  <div>
                    <h3 className="text-on-surface font-medium">{dest.name}</h3>
                    <p className="text-on-surface-variant text-sm uppercase">
                      {dest.type}
                    </p>
                  </div>
                </div>
                {/* Status indicator - clickable */}
                <button
                  onClick={() => latestJob && setSelectedJobId(latestJob.id)}
                  className={`p-1.5 rounded-full ${status.bg} hover:opacity-80 transition-opacity`}
                  title={latestJob ? `Lần sync cuối: ${getStatusLabel(latestJob.status)}` : "Chưa có lịch sử sync"}
                >
                  <span className={`material-symbols-outlined text-[18px] ${status.color}`}>
                    {status.icon}
                  </span>
                </button>
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <Row label="Máy chủ" value={`${dest.host}:${dest.port}`} />
                <Row label="Tài khoản" value={dest.username} />
                <Row label="Đường dẫn" value={dest.base_path} />
                <Row label="Xung đột" value={dest.conflict_strategy} />
                <Row
                  label="Lần sync cuối"
                  value={
                    dest.last_synced_at
                      ? new Date(dest.last_synced_at).toLocaleDateString()
                      : "Chưa có"
                  }
                />
                {latestJob && (
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Kết quả</span>
                    <span className={status.color}>
                      {latestJob.success_files}/{latestJob.total_files} file
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex gap-2 flex-wrap">
                <button
                  onClick={() => handleSync(dest)}
                  disabled={syncMutation.isPending}
                  className="flex-1 px-3 py-2 text-sm bg-green-500/10 text-green-500 rounded-lg hover:bg-green-500/20 disabled:opacity-50"
                >
                  {syncMutation.isPending ? "..." : "Sync"}
                </button>
                <button
                  onClick={() => handleViewRules(dest)}
                  className="px-3 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80"
                >
                  Rules
                </button>
                <button
                  onClick={() => openEdit(dest)}
                  className="px-3 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80"
                >
                  Sửa
                </button>
                <button
                  onClick={() => {
                    if (confirm("Xóa máy đích này?"))
                      deleteMutation.mutate(dest.id);
                  }}
                  className="px-3 py-2 text-sm bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    delete
                  </span>
                </button>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-on-surface text-lg font-semibold mb-4">
                {editingDest ? "Sửa máy đích" : "Thêm máy đích"}
              </h3>
              <div className="space-y-4">
                <Field
                  label="Tên"
                  value={form.name}
                  onChange={(v) => setForm({ ...form, name: v })}
                />
                <div>
                  <label className="block text-on-surface-variant text-sm mb-1">
                    Loại
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        type: e.target.value as DestinationType,
                        port: e.target.value === "sftp" ? 22 : 21,
                      })
                    }
                    className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="sftp">SFTP</option>
                    <option value="ftp">FTP</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field
                    label="Máy chủ"
                    value={form.host}
                    onChange={(v) => setForm({ ...form, host: v })}
                  />
                  <Field
                    label="Cổng"
                    value={String(form.port)}
                    onChange={(v) =>
                      setForm({ ...form, port: parseInt(v) || 22 })
                    }
                    type="number"
                  />
                </div>
                <Field
                  label="Tài khoản"
                  value={form.username}
                  onChange={(v) => setForm({ ...form, username: v })}
                />
                <Field
                  label="Mật khẩu"
                  value={form.password}
                  onChange={(v) => setForm({ ...form, password: v })}
                  type="password"
                  placeholder={editingDest ? "Để trống giữ nguyên" : ""}
                />
                <Field
                  label="Đường dẫn"
                  value={form.base_path}
                  onChange={(v) => setForm({ ...form, base_path: v })}
                />
                <div>
                  <label className="block text-on-surface-variant text-sm mb-1">
                    Chính sách xung đột
                  </label>
                  <select
                    value={form.conflict_strategy}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        conflict_strategy: e.target.value as ConflictStrategy,
                      })
                    }
                    className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="skip">Bỏ qua</option>
                    <option value="overwrite">Ghi đè</option>
                    <option value="rename">Đổi tên</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleTest}
                    disabled={testMutation.isPending}
                    className="px-4 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80 disabled:opacity-50"
                  >
                    {testMutation.isPending
                      ? "Đang kiểm tra..."
                      : "Kiểm tra kết nối"}
                  </button>
                  {testResult && (
                    <span
                      className={`text-sm ${testResult.success ? "text-green-500" : "text-red-500"}`}
                    >
                      {testResult.message}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-on-surface-variant hover:text-on-surface"
                >
                  Hủy
                </button>
                <button
                  onClick={handleSave}
                  disabled={
                    createMutation.isPending || updateMutation.isPending
                  }
                  className="px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
                >
                  {editingDest ? "Cập nhật" : "Tạo"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rules Panel */}
      {showRules && selectedDest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-on-surface text-lg font-semibold">
                  Rules - {selectedDest.name}
                </h3>
                <button
                  onClick={() => {
                    setShowRules(false);
                    setSelectedDest(null);
                  }}
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              {rules.length === 0 ? (
                <p className="text-on-surface-variant text-sm text-center py-4">
                  Chưa có rule nào
                </p>
              ) : (
                <div className="space-y-2">
                  {rules.map((rule) => (
                    <div
                      key={rule.id}
                      className="p-3 bg-surface-container-high rounded-lg flex items-center justify-between"
                    >
                      <div>
                        <p className="text-on-surface text-sm font-medium">
                          {rule.name}
                        </p>
                        <p className="text-on-surface-variant text-xs">
                          Pattern: {rule.file_pattern} | Priority:{" "}
                          {rule.priority}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          if (confirm("Xóa rule này?"))
                            deleteRuleMutation.mutate(rule.id);
                        }}
                        className="text-red-500 hover:text-red-700"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          delete
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {showRuleForm ? (
                <div className="mt-4 p-4 bg-surface-container-high rounded-lg space-y-3">
                  <Field
                    label="Tên rule"
                    value={ruleForm.name}
                    onChange={(v) => setRuleForm({ ...ruleForm, name: v })}
                  />
                  <Field
                    label="File pattern"
                    value={ruleForm.file_pattern}
                    onChange={(v) =>
                      setRuleForm({ ...ruleForm, file_pattern: v })
                    }
                    placeholder="*.sql, *.dump"
                  />
                  <Field
                    label="Thư mục con"
                    value={ruleForm.sub_directory}
                    onChange={(v) =>
                      setRuleForm({ ...ruleForm, sub_directory: v })
                    }
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleAddRule}
                      disabled={createRuleMutation.isPending || !ruleForm.name}
                      className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm hover:opacity-90 disabled:opacity-50"
                    >
                      Thêm
                    </button>
                    <button
                      onClick={() => setShowRuleForm(false)}
                      className="px-4 py-2 text-on-surface-variant text-sm"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowRuleForm(true)}
                  className="mt-4 w-full px-4 py-2 border border-dashed border-outline-variant rounded-lg text-on-surface-variant hover:text-on-surface hover:border-primary text-sm"
                >
                  + Thêm rule
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sync Result Modal */}
      {syncResult && (
        <SyncResultModal
          result={syncResult}
          onClose={() => setSyncResult(null)}
        />
      )}

      {/* Job Detail Modal */}
      {selectedJobId && jobDetailQuery.data && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-on-surface text-lg font-semibold">
                  Job Detail
                </h3>
                <button
                  onClick={() => setSelectedJobId(null)}
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              {(() => {
                const job = jobDetailQuery.data;
                const status = getStatusIcon(job);
                return (
                  <>
                    <div
                      className={`p-4 rounded-lg mb-4 ${status.bg}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`material-symbols-outlined ${status.color}`}
                        >
                          {status.icon}
                        </span>
                        <span className="text-on-surface font-medium">
                          {getStatusLabel(job.status)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm mb-4">
                      <Row
                        label="Started"
                        value={new Date(job.started_at).toLocaleString()}
                      />
                      {job.completed_at && (
                        <Row
                          label="Completed"
                          value={new Date(job.completed_at).toLocaleString()}
                        />
                      )}
                      <Row label="Total files" value={String(job.total_files)} />
                      <Row
                        label="Success"
                        value={
                          <span className="text-green-500">
                            {job.success_files}
                          </span>
                        }
                      />
                      <Row
                        label="Failed"
                        value={
                          <span className="text-red-500">
                            {job.failed_files}
                          </span>
                        }
                      />
                    </div>

                    {job.files && job.files.length > 0 && (
                      <div>
                        <p className="text-on-surface-variant text-xs mb-2">
                          Files:
                        </p>
                        <div className="bg-surface-container-high rounded-lg p-3 max-h-40 overflow-y-auto">
                          {job.files.map((f) => (
                            <div
                              key={f.id}
                              className="flex items-center justify-between py-1 text-xs"
                            >
                              <span className="text-on-surface truncate">
                                {f.file_name}
                              </span>
                              <span
                                className={
                                  f.status === "completed"
                                    ? "text-green-500"
                                    : f.status === "failed"
                                      ? "text-red-500"
                                      : "text-on-surface-variant"
                                }
                              >
                                {f.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {job.logs && job.logs.length > 0 && (
                      <div className="mt-4">
                        <p className="text-on-surface-variant text-xs mb-2">
                          Logs:
                        </p>
                        <pre className="bg-surface-container-high rounded-lg p-3 max-h-32 overflow-y-auto text-xs font-mono text-on-surface">
                          {job.logs.join("\n")}
                        </pre>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between">
      <span className="text-on-surface-variant">{label}</span>
      <span className="text-on-surface">{value}</span>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-on-surface-variant text-sm mb-1">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
      />
    </div>
  );
}
