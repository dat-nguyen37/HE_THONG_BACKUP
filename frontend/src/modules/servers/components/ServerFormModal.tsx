import { FormEvent, useState } from "react";
import { CreateSshServerDTO, SshServer, TestConnectionResult } from "../../../services/sshApi";
import { useCreateServer, useTestConnection, useUpdateServer } from "../hooks/useServers";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import Tabs from "../../../shared/components/Tabs";
import { Field, Input, PasswordInput, Textarea } from "../../../shared/components/Field";
import { ErrorState } from "../../../shared/components/States";
import Icon from "../../../shared/components/Icon";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { cn } from "../../../shared/utils/cn";

type AuthType = "password" | "key";

interface Props {
  open: boolean;
  /** null = thêm mới */
  editing: SshServer | null;
  onClose: () => void;
}

export default function ServerFormModal(props: Props) {
  return props.open ? <ServerForm key={props.editing?.id ?? "new"} {...props} /> : null;
}

function ServerForm({ editing, onClose }: Props) {
  const toast = useToast();
  const createMutation = useCreateServer();
  const updateMutation = useUpdateServer();
  const testMutation = useTestConnection();

  const [form, setForm] = useState<CreateSshServerDTO>({
    name: editing?.name ?? "",
    host: editing?.host ?? "",
    port: editing?.port ?? 22,
    username: editing?.username ?? "",
    auth_type: editing?.auth_type ?? "password",
    password: "",
    private_key: "",
    passphrase: "",
  });
  const [testResult, setTestResult] = useState<TestConnectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!editing;
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const authChanged = isEdit && form.auth_type !== editing!.auth_type;
  // Đổi kiểu xác thực khi sửa → phải nhập secret mới
  const needSecret = !isEdit || authChanged;

  function set<K extends keyof CreateSshServerDTO>(key: K, value: CreateSshServerDTO[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setTestResult(null);
  }

  function payload(): CreateSshServerDTO {
    const data: CreateSshServerDTO = { ...form, port: form.port || 22 };
    if (!data.password) delete data.password;
    if (!data.private_key) delete data.private_key;
    if (!data.passphrase) delete data.passphrase;
    return data;
  }

  function handleTest() {
    setTestResult(null);
    testMutation.mutate(payload(), {
      onSuccess: (res) => setTestResult(res),
      onError: (err) => setTestResult({ success: false, latencyMs: 0, message: errorMessage(err, "Kiểm tra thất bại") }),
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const done = () => {
      toast.success(isEdit ? `Đã cập nhật "${form.name}"` : `Đã thêm máy chủ "${form.name}"`);
      onClose();
    };
    const onError = (err: unknown) => setError(errorMessage(err, "Lưu thất bại"));
    if (isEdit) updateMutation.mutate({ id: editing!.id, data: payload() }, { onSuccess: done, onError });
    else createMutation.mutate(payload(), { onSuccess: done, onError });
  }

  const hasSecret = form.auth_type === "password" ? !!form.password : !!form.private_key;
  const isValid = !!form.name.trim() && !!form.host.trim() && !!form.username.trim() && (!needSecret || hasSecret);
  // Kiểm tra kết nối cần secret thật (khi sửa mà để trống thì không test được)
  const canTest = isValid && hasSecret;

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isSaving}
      title={isEdit ? "Sửa máy chủ SSH" : "Thêm máy chủ SSH"}
      description="Mật khẩu và private key được mã hoá trước khi lưu. Lần kết nối đầu tiên sẽ ghi nhận vân tay host key của máy."
      footer={
        <>
          <Button
            variant="ghost"
            icon="power"
            onClick={handleTest}
            loading={testMutation.isPending}
            disabled={!canTest || isSaving}
            title={!canTest && isEdit ? "Nhập lại mật khẩu / key để kiểm tra" : undefined}
            className="mr-auto"
          >
            Kiểm tra kết nối
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Huỷ
          </Button>
          <Button variant="primary" type="submit" form="server-form" loading={isSaving} disabled={!isValid}>
            {isEdit ? "Lưu thay đổi" : "Thêm máy chủ"}
          </Button>
        </>
      }
    >
      <form id="server-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Tên máy chủ" required>
          {(id) => <Input id={id} value={form.name} placeholder="VD: App server 01" onChange={(e) => set("name", e.target.value)} />}
        </Field>
        <div className="grid grid-cols-[1fr_7rem] gap-4">
          <Field label="Host / IP" required hint={isEdit ? "Đổi host/cổng sẽ ghi nhận lại host key ở lần kết nối sau" : undefined}>
            {(id) => <Input id={id} mono value={form.host} placeholder="192.168.1.100" onChange={(e) => set("host", e.target.value)} />}
          </Field>
          <Field label="Cổng">
            {(id) => <Input id={id} mono type="number" value={form.port || ""} placeholder="22" onChange={(e) => set("port", parseInt(e.target.value) || 0)} />}
          </Field>
        </div>
        <Field label="Tài khoản" required>
          {(id) => <Input id={id} mono autoComplete="off" value={form.username} placeholder="ubuntu" onChange={(e) => set("username", e.target.value)} />}
        </Field>

        <Field label="Xác thực">
          <Tabs<AuthType>
            variant="segment"
            tabs={[
              { key: "password", label: "Mật khẩu", icon: "password" },
              { key: "key", label: "Private key", icon: "key" },
            ]}
            active={form.auth_type}
            onChange={(t) => set("auth_type", t)}
          />
        </Field>

        {form.auth_type === "password" ? (
          <Field label="Mật khẩu" required={needSecret} hint={!needSecret ? "Để trống = giữ mật khẩu cũ" : undefined}>
            {(id) => (
              <PasswordInput
                id={id}
                autoComplete="new-password"
                value={form.password ?? ""}
                placeholder={!needSecret ? "•••••• (không đổi)" : undefined}
                onChange={(e) => set("password", e.target.value)}
              />
            )}
          </Field>
        ) : (
          <>
            <Field label="Private key" required={needSecret} hint={!needSecret ? "Để trống = giữ key cũ" : "OpenSSH hoặc PEM"}>
              {(id) => (
                <Textarea
                  id={id}
                  mono
                  rows={4}
                  value={form.private_key ?? ""}
                  placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                  onChange={(e) => set("private_key", e.target.value)}
                />
              )}
            </Field>
            <Field label="Passphrase (nếu có)">
              {(id) => <PasswordInput id={id} autoComplete="off" value={form.passphrase ?? ""} onChange={(e) => set("passphrase", e.target.value)} />}
            </Field>
          </>
        )}

        {testResult && (
          <div
            role="status"
            className={cn(
              "flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-body-md",
              testResult.success ? "border-success/30 bg-success/10" : "border-error/30 bg-error/10",
            )}
          >
            <Icon name={testResult.success ? "check_circle" : "error"} size={20} className={testResult.success ? "text-success" : "text-error"} />
            <div className="flex-1 min-w-0">
              <p className="text-on-surface break-words">{testResult.message}</p>
              {testResult.serverInfo && (
                <p className="text-body-sm text-on-surface-variant">
                  {testResult.serverInfo.hostname} · {testResult.serverInfo.os}
                </p>
              )}
            </div>
            {testResult.success && <span className="text-body-sm text-on-surface-variant tabular-nums">{testResult.latencyMs} ms</span>}
          </div>
        )}

        {error && <ErrorState variant="inline" title="Không lưu được" message={error} />}
      </form>
    </Modal>
  );
}
