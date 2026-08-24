import { useState } from "react";
import { CreateSshServerDTO } from "../../../services/sshApi";
import { useCreateServer, useTestConnection } from "../hooks/useServers";

interface Props {
  onClose: () => void;
}

export default function ServerFormInline({ onClose }: Props) {
  const createMutation = useCreateServer();
  const testMutation = useTestConnection();

  const [form, setForm] = useState<CreateSshServerDTO>({
    name: "",
    host: "",
    port: 22,
    username: "",
    auth_type: "password",
    password: "",
    private_key: "",
    passphrase: "",
  });

  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    latencyMs?: number;
    serverInfo?: any;
  } | null>(null);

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

  function handleCreate() {
    createMutation.mutate(form, {
      onSuccess: () => onClose(),
    });
  }

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 mb-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-headline-sm text-headline-sm text-on-surface">
          Thêm SSH Server
        </h2>
        <button
          onClick={onClose}
          className="material-symbols-outlined text-on-surface-variant hover:text-on-surface p-1 rounded"
        >
          close
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Name */}
        <div className="flex flex-col gap-1.5">
          <label className="font-label-md text-label-md text-on-surface-variant">
            Tên server
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Production Server"
            className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-sm focus:border-primary outline-none"
          />
        </div>

        {/* Host + Port */}
        <div className="flex flex-col gap-1.5">
          <label className="font-label-md text-label-md text-on-surface-variant">
            Host / IP
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={form.host}
              onChange={(e) => setForm({ ...form, host: e.target.value })}
              placeholder="192.168.1.100"
              className="flex-1 bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-sm focus:border-primary outline-none"
            />
            <input
              type="number"
              value={form.port}
              onChange={(e) =>
                setForm({ ...form, port: parseInt(e.target.value) || 22 })
              }
              className="w-20 bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-sm focus:border-primary outline-none"
            />
          </div>
        </div>

        {/* Username */}
        <div className="flex flex-col gap-1.5">
          <label className="font-label-md text-label-md text-on-surface-variant">
            Tài khoản
          </label>
          <input
            type="text"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder="root"
            className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-sm focus:border-primary outline-none"
          />
        </div>

        {/* Auth Type */}
        <div className="flex flex-col gap-1.5">
          <label className="font-label-md text-label-md text-on-surface-variant">
            Xác thực
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setForm({ ...form, auth_type: "password" })}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                form.auth_type === "password"
                  ? "bg-primary/10 border-primary text-primary"
                  : "border-outline-variant text-on-surface-variant hover:bg-surface-container-high"
              }`}
            >
              Mật khẩu
            </button>
            <button
              onClick={() => setForm({ ...form, auth_type: "key" })}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                form.auth_type === "key"
                  ? "bg-primary/10 border-primary text-primary"
                  : "border-outline-variant text-on-surface-variant hover:bg-surface-container-high"
              }`}
            >
              Private Key
            </button>
          </div>
        </div>

        {/* Password or Key */}
        {form.auth_type === "password" ? (
          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Mật khẩu
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="********"
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-sm focus:border-primary outline-none"
            />
          </div>
        ) : (
          <>
            <div className="md:col-span-2 flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">
                Private Key
              </label>
              <textarea
                value={form.private_key}
                onChange={(e) =>
                  setForm({ ...form, private_key: e.target.value })
                }
                placeholder="-----BEGIN OPENSSH PRIVATE KEY-----&#10;...&#10;-----END OPENSSH PRIVATE KEY-----"
                rows={4}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-sm font-mono focus:border-primary outline-none resize-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">
                Passphrase (tùy chọn)
              </label>
              <input
                type="password"
                value={form.passphrase}
                onChange={(e) =>
                  setForm({ ...form, passphrase: e.target.value })
                }
                placeholder="Passphrase cho key (nếu có)"
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-sm focus:border-primary outline-none"
              />
            </div>
          </>
        )}
      </div>

      {/* Test Result */}
      {testResult && (
        <div
          className={`mt-4 p-3 rounded-lg text-sm ${
            testResult.success
              ? "bg-green-500/10 border border-green-500/20 text-green-500"
              : "bg-error/10 border border-error/20 text-error"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">
              {testResult.success ? "check_circle" : "error"}
            </span>
            {testResult.message}
            {testResult.latencyMs && (
              <span className="text-xs opacity-70">
                ({testResult.latencyMs}ms)
              </span>
            )}
          </div>
          {testResult.serverInfo && (
            <div className="mt-2 text-xs opacity-70">
              <p>Hệ điều hành: {testResult.serverInfo.os}</p>
              <p>Thời gian hoạt động: {testResult.serverInfo.uptime}</p>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 mt-5">
        <button
          onClick={onClose}
          className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface font-headline-sm transition-colors active:scale-95"
        >
          Hủy
        </button>
        <button
          onClick={handleTest}
          disabled={
            testMutation.isPending || !form.host || !form.username
          }
          className="flex-1 py-2.5 border border-outline-variant text-on-surface rounded-lg text-sm font-medium hover:bg-surface-container-high disabled:opacity-50 transition-colors"
        >
          {testMutation.isPending ? "Đang kiểm tra..." : "Kiểm tra kết nối"}
        </button>
        <button
          onClick={handleCreate}
          disabled={
            createMutation.isPending ||
            !form.name ||
            !form.host ||
            !form.username ||
            (form.auth_type === "password" && !form.password) ||
            (form.auth_type === "key" && !form.private_key)
          }
          className="flex-1 py-2.5 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {createMutation.isPending ? "Đang lưu..." : "Lưu server"}
        </button>
      </div>
    </div>
  );
}
