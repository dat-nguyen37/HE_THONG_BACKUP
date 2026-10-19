import { useState } from "react";
import { CloudSource, CloudSourceType } from "../../../services/filesyncApi";
import {
  useSources,
  useCreateSource,
  useUpdateSource,
  useDeleteSource,
  useTestSource,
} from "../hooks/useFileSync";

export default function SourcesTab() {
  const sourcesQuery = useSources();
  const createMutation = useCreateSource();
  const updateMutation = useUpdateSource();
  const deleteMutation = useDeleteSource();
  const testMutation = useTestSource();

  const [showForm, setShowForm] = useState(false);
  const [editingSource, setEditingSource] = useState<CloudSource | null>(null);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    type: "sftp" as CloudSourceType,
    host: "",
    port: 22,
    username: "",
    password: "",
    private_key: "",
    bucket: "",
    region: "",
    endpoint: "",
    access_key: "",
    secret_key: "",
  });

  const sources = sourcesQuery.data ?? [];

  function openCreate() {
    setEditingSource(null);
    setForm({
      name: "",
      type: "sftp",
      host: "",
      port: 22,
      username: "",
      password: "",
      private_key: "",
      bucket: "",
      region: "",
      endpoint: "",
      access_key: "",
      secret_key: "",
    });
    setTestResult(null);
    setShowForm(true);
  }

  function openEdit(source: CloudSource) {
    setEditingSource(source);
    setForm({
      name: source.name,
      type: source.type,
      host: source.host || "",
      port: source.port || 22,
      username: source.username || "",
      password: "",
      private_key: "",
      bucket: source.bucket || "",
      region: source.region || "",
      endpoint: source.endpoint || "",
      access_key: "",
      secret_key: "",
    });
    setTestResult(null);
    setShowForm(true);
  }

  function handleTest() {
    setTestResult(null);
    // Đang sửa: gửi kèm source_id để backend dùng secret đã lưu cho các ô để trống
    // (trước đây gửi secret rỗng → test luôn thất bại)
    const payload = editingSource ? { ...form, source_id: editingSource.id } : form;
    testMutation.mutate(payload, {
      onSuccess: (res) => setTestResult(res),
      onError: (err) =>
        setTestResult({
          success: false,
          message: err instanceof Error ? err.message : "Test failed",
        }),
    });
  }

  function handleTestSource(source: CloudSource) {
    setTestingId(source.id);
    testMutation.mutate(
      {
        source_id: source.id,
        type: source.type,
      },
      {
        onSuccess: (res) => {
          setTestResult(res);
          setTestingId(null);
          sourcesQuery.refetch();
        },
        onError: (err) => {
          setTestResult({
            success: false,
            message: err instanceof Error ? err.message : "Test failed",
          });
          setTestingId(null);
        },
      },
    );
  }

  function handleSave() {
    const mutation = editingSource ? updateMutation : createMutation;
    mutation.mutate(
      editingSource ? { id: editingSource.id, data: form } : form,
      {
        onSuccess: () => {
          setShowForm(false);
          setEditingSource(null);
        },
      },
    );
  }

  function getTypeIcon(type: CloudSourceType) {
    switch (type) {
      case "sftp":
        return "folder_open";
      case "ftp":
        return "cloud_upload";
      case "s3":
        return "storage";
      default:
        return "help";
    }
  }

  function getTypeColor(type: CloudSourceType) {
    switch (type) {
      case "sftp":
        return "bg-blue-500";
      case "ftp":
        return "bg-green-500";
      case "s3":
        return "bg-orange-500";
      default:
        return "bg-gray-500";
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-on-surface-variant text-sm">
          Quản lý nguồn lưu trữ (SFTP, FTP, S3)
        </p>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Thêm nguồn
        </button>
      </div>

      {sourcesQuery.isPending ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : sources.length === 0 ? (
        <div className="text-center py-12 bg-surface-container rounded-xl">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant">
            cloud_off
          </span>
          <h3 className="mt-4 text-on-surface font-medium">
            Chưa có nguồn nào
          </h3>
          <p className="mt-2 text-on-surface-variant text-sm">
            Thêm nguồn cloud để bắt đầu
          </p>
          <button
            onClick={openCreate}
            className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
          >
            Thêm nguồn
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sources.map((source) => (
            <div
              key={source.id}
              className="bg-surface-container rounded-xl border border-outline-variant p-4 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg ${getTypeColor(source.type)}`}
                  >
                    <span className="material-symbols-outlined text-white text-[20px]">
                      {getTypeIcon(source.type)}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-on-surface font-medium">
                      {source.name}
                    </h3>
                    <p className="text-on-surface-variant text-sm uppercase">
                      {source.type}
                    </p>
                  </div>
                </div>
                <div
                  className={`w-2 h-2 rounded-full ${source.is_active ? "bg-green-500" : "bg-gray-400"}`}
                />
              </div>

              <div className="mt-4 space-y-2 text-sm">
                {source.type === "s3" ? (
                  <>
                    <Row label="Bucket" value={source.bucket || "N/A"} />
                    <Row label="Vùng" value={source.region || "N/A"} />
                  </>
                ) : (
                  <>
                    <Row
                      label="Máy chủ"
                      value={`${source.host}:${source.port}`}
                    />
                    <Row label="Tài khoản" value={source.username || "N/A"} />
                  </>
                )}
                <div className="flex items-center gap-2 pt-2 border-t border-outline-variant">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      source.last_test_status === "success"
                        ? "bg-green-500"
                        : source.last_test_status === "failed"
                          ? "bg-red-500"
                          : "bg-gray-400"
                    }`}
                  />
                  <span className="text-xs text-on-surface-variant">
                    {source.last_test_status === "success"
                      ? "Đã kết nối"
                      : source.last_test_status === "failed"
                        ? "Lỗi kết nối"
                        : "Chưa kiểm tra"}
                  </span>
                  {source.last_tested_at && (
                    <span className="text-xs text-on-surface-variant/50">
                      • {new Date(source.last_tested_at).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => handleTestSource(source)}
                  disabled={testingId === source.id}
                  className="flex-1 px-3 py-2 text-sm bg-green-500/10 text-green-500 rounded-lg hover:bg-green-500/20 disabled:opacity-50 flex items-center justify-center gap-1"
                >
                  {testingId === source.id ? (
                    <>
                      <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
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
                      Đang kiểm tra...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[16px]">
                        power
                      </span>
                      Kiểm tra
                    </>
                  )}
                </button>
                <button
                  onClick={() => openEdit(source)}
                  className="px-3 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80"
                >
                  Sửa
                </button>
                <button
                  onClick={() => {
                    if (confirm("Xóa nguồn này?"))
                      deleteMutation.mutate(source.id);
                  }}
                  className="px-3 py-2 text-sm bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    delete
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Test Result */}
      {testResult && (
        <div
          className={`p-4 rounded-xl border ${
            testResult.success
              ? "bg-green-500/10 border-green-500/20"
              : "bg-red-500/10 border-red-500/20"
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`material-symbols-outlined ${
                testResult.success ? "text-green-500" : "text-red-500"
              }`}
            >
              {testResult.success ? "check_circle" : "error"}
            </span>
            <span
              className={testResult.success ? "text-green-500" : "text-red-500"}
            >
              {testResult.message}
            </span>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-on-surface text-lg font-semibold mb-4">
                {editingSource ? "Sửa nguồn" : "Thêm nguồn"}
              </h3>
              <div className="space-y-4">
                <Field
                  label="Tên"
                  value={form.name}
                  onChange={(v) => setForm({ ...form, name: v })}
                  placeholder="Nguồn S3 của tôi"
                />
                <div>
                  <label className="block text-on-surface-variant text-sm mb-1">
                    Loại
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => {
                      const type = e.target.value as CloudSourceType;
                      setForm({
                        ...form,
                        type,
                        port: type === "sftp" ? 22 : type === "ftp" ? 21 : 0,
                      });
                    }}
                    className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="sftp">SFTP</option>
                    <option value="ftp">FTP</option>
                    <option value="s3">S3 / S3-compatible</option>
                  </select>
                </div>

                {form.type !== "s3" ? (
                  <>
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
                      placeholder={editingSource ? "Để trống giữ nguyên" : ""}
                    />
                  </>
                ) : (
                  <>
                    <Field
                      label="Bucket"
                      value={form.bucket}
                      onChange={(v) => setForm({ ...form, bucket: v })}
                    />
                    <Field
                      label="Vùng (Region)"
                      value={form.region}
                      onChange={(v) => setForm({ ...form, region: v })}
                      placeholder="us-east-1"
                    />
                    <Field
                      label="Endpoint (tùy chọn)"
                      value={form.endpoint}
                      onChange={(v) => setForm({ ...form, endpoint: v })}
                      placeholder="https://minio.example.com"
                    />
                    <Field
                      label="Access Key"
                      value={form.access_key}
                      onChange={(v) => setForm({ ...form, access_key: v })}
                    />
                    <Field
                      label="Secret Key"
                      value={form.secret_key}
                      onChange={(v) => setForm({ ...form, secret_key: v })}
                      type="password"
                      placeholder={editingSource ? "Để trống giữ nguyên" : ""}
                    />
                  </>
                )}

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
                  {createMutation.isPending || updateMutation.isPending
                    ? "Đang lưu..."
                    : editingSource
                      ? "Cập nhật"
                      : "Tạo"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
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
