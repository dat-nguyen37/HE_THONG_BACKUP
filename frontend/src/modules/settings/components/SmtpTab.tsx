import { FormEvent, useEffect, useRef, useState } from "react";
import { useEmailConfig, useUpdateEmailConfig, useTestEmail } from "../hooks/useSettings";
import Card, { CardHeader } from "../../../shared/components/Card";
import Button from "../../../shared/components/Button";
import { Field, Input, PasswordInput, Switch } from "../../../shared/components/Field";
import { Badge } from "../../../shared/components/StatusBadge";
import { ErrorState, Skeleton } from "../../../shared/components/States";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";

const EMPTY = { smtpHost: "", smtpPort: 587, smtpSecure: false, smtpUser: "", smtpPassword: "", smtpFromEmail: "", smtpFromName: "InfraHub" };

export default function SmtpTab() {
  const toast = useToast();
  const canWrite = useCanWrite();
  const configQuery = useEmailConfig();
  const updateMutation = useUpdateEmailConfig();
  const testMutation = useTestEmail();
  const config = configQuery.data;

  const [form, setForm] = useState(EMPTY);
  const [testEmail, setTestEmail] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);

  // Điền form một lần khi dữ liệu về — không ghi đè thứ người dùng đang sửa
  const filled = useRef(false);
  useEffect(() => {
    if (!config || filled.current) return;
    filled.current = true;
    setForm({
      smtpHost: config.smtpHost || "",
      smtpPort: config.smtpPort || 587,
      smtpSecure: !!config.smtpSecure,
      smtpUser: config.smtpUser || "",
      smtpPassword: "",
      smtpFromEmail: config.smtpFromEmail || "",
      smtpFromName: config.smtpFromName || "InfraHub",
    });
  }, [config]);

  function set<K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaveError(null);
    const data: any = { ...form };
    if (!data.smtpPassword) delete data.smtpPassword;
    updateMutation.mutate(data, {
      onSuccess: () => {
        toast.success("Đã lưu cấu hình SMTP");
        setForm((f) => ({ ...f, smtpPassword: "" }));
      },
      onError: (err) => setSaveError(errorMessage(err, "Lưu thất bại")),
    });
  }

  function handleTest() {
    testMutation.mutate(testEmail.trim(), {
      onSuccess: (res) => (res.success ? toast.success(`Đã gửi email thử tới ${testEmail}`) : toast.error(res.message || "Gửi thất bại")),
      onError: (err) => toast.error(errorMessage(err, "Gửi thất bại")),
      onSettled: () => configQuery.refetch(),
    });
  }

  if (configQuery.isPending) return <Skeleton className="h-96 w-full rounded-lg" />;
  if (configQuery.isError) return <ErrorState message={errorMessage(configQuery.error)} onRetry={() => configQuery.refetch()} />;

  const isValid = !!form.smtpHost.trim() && !!form.smtpUser.trim() && !!form.smtpFromEmail.trim() && (!!config || !!form.smtpPassword);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-4 items-start">
      <Card>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <CardHeader title="Máy chủ SMTP" description="Dùng để gửi thông báo sao lưu/khôi phục và email đặt lại mật khẩu. Mật khẩu được mã hoá khi lưu." />
          <fieldset disabled={!canWrite} className="flex flex-col gap-4">
            <div className="grid grid-cols-[1fr_7rem] gap-4">
              <Field label="SMTP host" required>
                {(id) => <Input id={id} mono value={form.smtpHost} placeholder="smtp.gmail.com" onChange={(e) => set("smtpHost", e.target.value)} />}
              </Field>
              <Field label="Cổng">
                {(id) => (
                  <Input
                    id={id}
                    mono
                    type="number"
                    value={form.smtpPort || ""}
                    onChange={(e) => {
                      const port = parseInt(e.target.value) || 0;
                      setForm((f) => ({ ...f, smtpPort: port, smtpSecure: port === 465 ? true : port === 587 ? false : f.smtpSecure }));
                    }}
                  />
                )}
              </Field>
            </div>
            <Switch
              checked={form.smtpSecure}
              onChange={(v) => setForm((f) => ({ ...f, smtpSecure: v, smtpPort: v ? 465 : 587 }))}
              label="SSL/TLS ngay từ đầu (cổng 465)"
              description="Tắt nếu dùng STARTTLS (cổng 587)."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Tài khoản" required>
                {(id) => <Input id={id} autoComplete="off" value={form.smtpUser} onChange={(e) => set("smtpUser", e.target.value)} />}
              </Field>
              <Field label="Mật khẩu" required={!config} hint={config ? "Để trống = giữ mật khẩu cũ" : "Gmail: dùng App Password"}>
                {(id) => (
                  <PasswordInput
                    id={id}
                    autoComplete="new-password"
                    value={form.smtpPassword}
                    placeholder={config ? "•••••• (không đổi)" : undefined}
                    onChange={(e) => set("smtpPassword", e.target.value)}
                  />
                )}
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Email gửi" required>
                {(id) => <Input id={id} type="email" value={form.smtpFromEmail} placeholder="noreply@congty.vn" onChange={(e) => set("smtpFromEmail", e.target.value)} />}
              </Field>
              <Field label="Tên người gửi">
                {(id) => <Input id={id} value={form.smtpFromName} onChange={(e) => set("smtpFromName", e.target.value)} />}
              </Field>
            </div>
          </fieldset>
          {saveError && <ErrorState variant="inline" title="Không lưu được" message={saveError} />}
          {canWrite && (
            <div className="flex justify-end pt-2">
              <Button variant="primary" type="submit" loading={updateMutation.isPending} disabled={!isValid}>
                Lưu cấu hình
              </Button>
            </div>
          )}
        </form>
      </Card>

      <Card className="flex flex-col gap-4">
        <CardHeader title="Gửi email thử" />
        {config ? (
          <div className="flex flex-wrap items-center gap-2 text-body-sm">
            {config.lastTestStatus === "success" ? (
              <Badge tone="success">Lần thử gần nhất thành công</Badge>
            ) : config.lastTestStatus === "failed" ? (
              <Badge tone="error">Lần thử gần nhất thất bại</Badge>
            ) : (
              <Badge tone="neutral">Chưa thử</Badge>
            )}
            {config.lastTestedAt && (
              <span className="text-outline" title={formatTimestamp(config.lastTestedAt)}>
                {formatRelativeTime(config.lastTestedAt)}
              </span>
            )}
          </div>
        ) : (
          <p className="text-body-sm text-on-surface-variant">Lưu cấu hình trước khi gửi thử.</p>
        )}
        {config?.lastTestStatus === "failed" && config.lastTestError && <p className="text-body-sm text-error break-words">{config.lastTestError}</p>}
        <Field label="Gửi tới">
          {(id) => <Input id={id} type="email" value={testEmail} placeholder="ban@congty.vn" onChange={(e) => setTestEmail(e.target.value)} />}
        </Field>
        <Button icon="send" onClick={handleTest} loading={testMutation.isPending} disabled={!config || !testEmail.includes("@")}>
          Gửi email thử
        </Button>
      </Card>
    </div>
  );
}
