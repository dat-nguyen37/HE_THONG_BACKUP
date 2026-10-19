import { useState } from "react";
import { Connection, CreateConnectionDTO, DatabaseType } from "../../../shared/types";
import { useCreateConnection, useUpdateConnection, useTestConnection } from "../hooks/useConnections";
import { DB_TYPES, EMPTY_FORM } from "../constants";

interface Props {
  editingConnection: Connection | null;
  onClose: () => void;
}

function defaultPort(type: DatabaseType): number {
  return DB_TYPES.find((d) => d.value === type)?.defaultPort || 5432;
}

export default function ConnectionFormModal({ editingConnection, onClose }: Props) {
  const createMutation = useCreateConnection();
  const updateMutation = useUpdateConnection();
  const testMutation = useTestConnection();

  const [form, setForm] = useState<CreateConnectionDTO>(() => {
    if (editingConnection) {
      return {
        name: editingConnection.name,
        type: editingConnection.type,
        host: editingConnection.host,
        port: editingConnection.port,
        username: editingConnection.username,
        password: "",
        databaseName: editingConnection.databaseName,
        uri: editingConnection.uri || "",
      };
    }
    return EMPTY_FORM;
  });

  const [showPassword, setShowPassword] = useState(false);
  const [connectionMode, setConnectionMode] = useState<"fields" | "uri">(
    editingConnection?.uri ? "uri" : "fields"
  );
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isTesting = testMutation.isPending;

  function handleTypeChange(type: DatabaseType) {
    setForm((prev) => ({ ...prev, type, port: defaultPort(type), uri: "" }));
    setConnectionMode("fields");
  }

  async function handleTest() {
    setTestResult(null);
    const testData: any = {
      ...form,
      // Ô port bị xoá trắng → dùng port mặc định của loại DB
      port: form.port || defaultPort(form.type),
      uri: form.type === "mongodb" && connectionMode === "uri" ? form.uri : undefined,
    };
    if (!testData.password) delete testData.password;

    testMutation.mutate(testData, {
      onSuccess: (res) => setTestResult(res),
      onError: (err) =>
        setTestResult({
          success: false,
          message: err instanceof Error ? err.message : "Test failed",
        }),
    });
  }

  async function handleSubmit() {
    const submitData: any = {
      ...form,
      // Ô port bị xoá trắng → dùng port mặc định của loại DB
      port: form.port || defaultPort(form.type),
      uri: form.type === "mongodb" && connectionMode === "uri" ? form.uri : undefined,
    };
    if (!submitData.password) delete submitData.password;

    const mutation = editingConnection
      ? updateMutation
      : createMutation;

    mutation.mutate(
      editingConnection
        ? { id: editingConnection.id, data: submitData }
        : submitData,
      {
        onSuccess: () => onClose(),
      }
    );
  }

  const isMongodbUri = form.type === "mongodb" && connectionMode === "uri";
  const isFormValid =
    form.name &&
    (isMongodbUri ? form.uri : form.host && form.username) &&
    form.databaseName &&
    (editingConnection || form.password);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-surface-container-low border border-outline-variant rounded-xl w-full max-w-lg mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-outline-variant">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">
            {editingConnection ? "Sửa kết nối" : "Thêm kết nối Database"}
          </h2>
          <button
            onClick={onClose}
            className="material-symbols-outlined text-on-surface-variant hover:text-on-surface p-1 rounded"
          >
            close
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Connection Name */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Tên kết nối
            </label>
            <input
              type="text"
              placeholder="VD: Production Database"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
            />
          </div>

          {/* Database Type */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Loại Database
            </label>
            <div className="relative">
              <select
                value={form.type}
                onChange={(e) => handleTypeChange(e.target.value as DatabaseType)}
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all appearance-none"
              >
                {DB_TYPES.map((db) => (
                  <option key={db.value} value={db.value}>
                    {db.label}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">
                expand_more
              </span>
            </div>
          </div>

          {/* Connection Mode Toggle for MongoDB */}
          {form.type === "mongodb" && (
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">
                Chế độ kết nối
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConnectionMode("fields")}
                  className={`flex-1 py-2.5 rounded-lg font-label-md text-label-md transition-all ${
                    connectionMode === "fields"
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container border border-outline-variant text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  Host / Port
                </button>
                <button
                  type="button"
                  onClick={() => setConnectionMode("uri")}
                  className={`flex-1 py-2.5 rounded-lg font-label-md text-label-md transition-all ${
                    connectionMode === "uri"
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container border border-outline-variant text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  URI (MongoDB Atlas)
                </button>
              </div>
            </div>
          )}

          {/* URI Input for MongoDB Atlas */}
          {isMongodbUri ? (
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">
                Connection URI
              </label>
              <input
                type="text"
                placeholder="mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/databaseName"
                value={form.uri || ""}
                onChange={(e) => {
                  const uri = e.target.value;
                  try {
                    if (
                      uri.startsWith("mongodb+srv://") ||
                      uri.startsWith("mongodb://")
                    ) {
                      const url = new URL(uri);
                      setForm({
                        ...form,
                        uri,
                        host: url.hostname,
                        port: 27017,
                        username: decodeURIComponent(url.username) || form.username,
                        password: decodeURIComponent(url.password) || form.password,
                        databaseName: url.pathname.replace("/", "") || form.databaseName,
                      });
                      return;
                    }
                  } catch {}
                  setForm({ ...form, uri });
                }}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all font-mono text-sm"
              />
              <p className="text-xs text-on-surface-variant">
                Dán connection string MongoDB Atlas
              </p>
            </div>
          ) : (
            <>
              {/* Host + Port */}
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-8 flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface-variant">
                    Host
                  </label>
                  <input
                    type="text"
                    placeholder="localhost"
                    value={form.host}
                    onChange={(e) => setForm({ ...form, host: e.target.value })}
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
                  />
                </div>
                <div className="col-span-4 flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface-variant">
                    Port
                  </label>
                  <input
                    type="number"
                    value={form.port || ""}
                    onChange={(e) =>
                      setForm({ ...form, port: parseInt(e.target.value) || 0 })
                    }
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
                  />
                </div>
              </div>
            </>
          )}

          {/* Username + Password + Database Name - Hidden when using URI mode */}
          {!isMongodbUri && (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">
                  Tài khoản
                </label>
                <input
                  type="text"
                  placeholder="admin"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">
                  Mật khẩu{" "}
                  {editingConnection && (
                    <span className="text-on-surface-variant/50">
                      (để trống giữ nguyên)
                    </span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder={editingConnection ? "••••••••" : "Nhập mật khẩu"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 pr-10 text-on-surface focus:border-primary outline-none transition-all"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">
                  Tên Database
                </label>
                <input
                  type="text"
                  placeholder="main_db"
                  value={form.databaseName}
                  onChange={(e) =>
                    setForm({ ...form, databaseName: e.target.value })
                  }
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
                />
              </div>
            </>
          )}

          {/* Test Connection */}
          <button
            onClick={handleTest}
            disabled={isTesting || !isFormValid}
            className="w-full py-3 bg-surface-container border border-outline-variant text-on-surface rounded-lg font-headline-sm flex items-center justify-center gap-2 hover:bg-surface-container-high active:scale-[0.99] transition-all disabled:opacity-50"
          >
            {isTesting ? (
              <>
                <svg
                  className="spinner"
                  viewBox="0 0 50 50"
                  style={{ width: 18, height: 18 }}
                >
                  <circle
                    className="path"
                    cx="25"
                    cy="25"
                    fill="none"
                    r="20"
                    stroke-width="5"
                  />
                </svg>
                Đang kiểm tra...
              </>
            ) : testResult ? (
              <>
                <span
                  className={`material-symbols-outlined ${testResult.success ? "text-green-500" : "text-[#ef4444]"}`}
                >
                  {testResult.success ? "check_circle" : "error"}
                </span>
                {testResult.message}
              </>
            ) : (
              <>
                <span className="material-symbols-outlined">power</span>
                Kiểm tra kết nối
              </>
            )}
          </button>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-5 border-t border-outline-variant">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface font-headline-sm transition-colors active:scale-95"
          >
            Hủy
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !isFormValid}
            className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
          >
            {isSubmitting
              ? "Đang lưu..."
              : editingConnection
                ? "Cập nhật kết nối"
                : "Lưu kết nối"}
          </button>
        </div>
      </div>
    </div>
  );
}
