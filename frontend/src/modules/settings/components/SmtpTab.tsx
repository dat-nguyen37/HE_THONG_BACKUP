import { useEffect, useRef, useState } from "react";
import {
  useEmailConfig,
  useUpdateEmailConfig,
  useTestEmail,
} from "../hooks/useSettings";

export default function SmtpTab() {
  const configQuery = useEmailConfig();
  const updateMutation = useUpdateEmailConfig();
  const testMutation = useTestEmail();

  const emailConfig = configQuery.data;

  const [form, setForm] = useState(() => ({
    smtpHost: emailConfig?.smtpHost || "",
    smtpPort: emailConfig?.smtpPort || 587,
    smtpSecure: emailConfig?.smtpSecure || false,
    smtpUser: emailConfig?.smtpUser || "",
    smtpPassword: "",
    smtpFromEmail: emailConfig?.smtpFromEmail || "",
    smtpFromName: emailConfig?.smtpFromName || "InfraHub",
  }));

  // Lần đầu vào trang cache rỗng → form khởi tạo trống; khi dữ liệu về thì điền vào form
  // (chỉ 1 lần để không ghi đè thứ người dùng đang sửa). Trước đây bấm Lưu sẽ ghi đè cấu hình bằng giá trị trống.
  const filledFromServer = useRef(false);
  useEffect(() => {
    if (!emailConfig || filledFromServer.current) return;
    filledFromServer.current = true;
    setForm((prev) => ({
      ...prev,
      smtpHost: emailConfig.smtpHost || "",
      smtpPort: emailConfig.smtpPort || 587,
      smtpSecure: emailConfig.smtpSecure || false,
      smtpUser: emailConfig.smtpUser || "",
      smtpFromEmail: emailConfig.smtpFromEmail || "",
      smtpFromName: emailConfig.smtpFromName || "InfraHub",
    }));
  }, [emailConfig]);

  const [testEmail, setTestEmail] = useState("");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function handleSave() {
    updateMutation.mutate(form, {
      onSuccess: () =>
        setMessage({ type: "success", text: "SMTP configuration saved" }),
      onError: (err) =>
        setMessage({
          type: "error",
          text: err instanceof Error ? err.message : "Save failed",
        }),
    });
  }

  function handleTest() {
    if (!testEmail) return;
    testMutation.mutate(testEmail, {
      onSuccess: (res) =>
        setMessage({
          type: res.success ? "success" : "error",
          text: res.success ? "Test email sent!" : res.message,
        }),
      onError: (err) =>
        setMessage({
          type: "error",
          text: err instanceof Error ? err.message : "Test failed",
        }),
    });
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-on-surface mb-1">
        Cấu hình SMTP
      </h2>
      <p className="text-on-surface-variant text-sm mb-6">
        Cấu hình email server để gửi thông báo
      </p>

      {message && (
        <div
          className={`mb-4 p-3 rounded-lg text-sm ${
            message.type === "success"
              ? "bg-green-500/10 border border-green-500/20 text-green-500"
              : "bg-error/10 border border-error/20 text-error"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-on-surface-variant">
              SMTP Host
            </label>
            <input
              type="text"
              value={form.smtpHost}
              onChange={(e) => setForm({ ...form, smtpHost: e.target.value })}
              placeholder="smtp.gmail.com"
              className="bg-surface-container-lowest border border-outline-variant rounded-lg px-4 py-2.5 text-on-surface focus:border-primary outline-none"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-on-surface-variant">
              SMTP Port
            </label>
            <input
              type="number"
              value={form.smtpPort}
              onChange={(e) => {
                const port = parseInt(e.target.value) || 587;
                setForm({ ...form, smtpPort: port, smtpSecure: port === 465 });
              }}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg px-4 py-2.5 text-on-surface focus:border-primary outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="smtpSecure"
            checked={form.smtpSecure}
            onChange={(e) =>
              setForm({
                ...form,
                smtpSecure: e.target.checked,
                smtpPort: e.target.checked ? 465 : 587,
              })
            }
            className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
          />
          <label htmlFor="smtpSecure" className="text-sm text-on-surface-variant">
            Sử dụng SSL/TLS (port 465)
          </label>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-on-surface-variant">
            Tài khoản
          </label>
          <input
            type="text"
            value={form.smtpUser}
            onChange={(e) => setForm({ ...form, smtpUser: e.target.value })}
            placeholder="your-email@gmail.com"
            className="bg-surface-container-lowest border border-outline-variant rounded-lg px-4 py-2.5 text-on-surface focus:border-primary outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-on-surface-variant">
            Mật khẩu{" "}
            {emailConfig && (
              <span className="text-on-surface-variant/50 font-normal">
                (để trống giữ nguyên)
              </span>
            )}
          </label>
          <input
            type="password"
            value={form.smtpPassword}
            onChange={(e) =>
              setForm({ ...form, smtpPassword: e.target.value })
            }
            placeholder={emailConfig ? "••••••••" : "Nhập mật khẩu"}
            className="bg-surface-container-lowest border border-outline-variant rounded-lg px-4 py-2.5 text-on-surface focus:border-primary outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-on-surface-variant">
              Email gửi
            </label>
            <input
              type="email"
              value={form.smtpFromEmail}
              onChange={(e) =>
                setForm({ ...form, smtpFromEmail: e.target.value })
              }
              placeholder="noreply@yourdomain.com"
              className="bg-surface-container-lowest border border-outline-variant rounded-lg px-4 py-2.5 text-on-surface focus:border-primary outline-none"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-on-surface-variant">
              Tên người gửi
            </label>
            <input
              type="text"
              value={form.smtpFromName}
              onChange={(e) =>
                setForm({ ...form, smtpFromName: e.target.value })
              }
              className="bg-surface-container-lowest border border-outline-variant rounded-lg px-4 py-2.5 text-on-surface focus:border-primary outline-none"
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={updateMutation.isPending || configQuery.isPending}
          className="px-6 py-2.5 bg-primary text-on-primary rounded-lg hover:opacity-90 disabled:opacity-50 transition-colors"
        >
          {updateMutation.isPending ? "Đang lưu..." : "Lưu cấu hình"}
        </button>
      </div>

      {/* Test Email */}
      <div className="mt-8 pt-6 border-t border-outline-variant">
        <h3 className="text-on-surface font-medium mb-4">Test Email</h3>
        <div className="flex gap-3">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="test@example.com"
            className="flex-1 bg-surface-container-lowest border border-outline-variant rounded-lg px-4 py-2.5 text-on-surface focus:border-primary outline-none"
          />
          <button
            onClick={handleTest}
            disabled={testMutation.isPending || !testEmail}
            className="px-6 py-2.5 bg-surface-container border border-outline-variant text-on-surface rounded-lg hover:bg-surface-container-high disabled:opacity-50 transition-colors"
          >
            {testMutation.isPending ? "Đang gửi..." : "Gửi test"}
          </button>
        </div>
        {emailConfig && (
          <div className="mt-4 text-xs text-on-surface-variant">
            <p>
              Trạng thái:{" "}
              {emailConfig.lastTestStatus === "success" ? (
                <span className="text-green-500">✓ Passed</span>
              ) : emailConfig.lastTestStatus === "failed" ? (
                <span className="text-error">✗ Failed</span>
              ) : (
                "Chưa test"
              )}
            </p>
            {emailConfig.lastTestedAt && (
              <p>
                Lần test cuối:{" "}
                {new Date(emailConfig.lastTestedAt).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
