import { FormEvent, useState } from "react";
import { CloudSource, CloudSourceType } from "../../../services/filesyncApi";
import { useCreateSource, useUpdateSource, useTestSource } from "../hooks/useFileSync";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import Tabs from "../../../shared/components/Tabs";
import { Checkbox, Field, Input, PasswordInput, Select, Textarea } from "../../../shared/components/Field";
import { ErrorState } from "../../../shared/components/States";
import Icon from "../../../shared/components/Icon";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { cn } from "../../../shared/utils/cn";
import { TARGET_TYPES, TARGET_TYPE_GUIDE, defaultTargetPort } from "../constants";
import GDriveFields, { GDriveFormState, initialGDrive, isGDriveValid } from "./GDriveFields";

interface Props {
  open: boolean;
  editing: CloudSource | null;
  onClose: () => void;
}

interface FormState extends GDriveFormState {
  name: string;
  type: CloudSourceType;
  host: string;
  port: number;
  username: string;
  password: string;
  private_key: string;
  bucket: string;
  region: string;
  endpoint: string;
  access_key: string;
  secret_key: string;
  ftp_tls_mode: "none" | "explicit" | "implicit";
  ftp_allow_self_signed: boolean;
}

function initial(src: CloudSource | null): FormState {
  return {
    name: src?.name ?? "",
    type: src?.type ?? "sftp",
    host: src?.host ?? "",
    port: src?.port ?? 22,
    username: src?.username ?? "",
    password: "",
    private_key: "",
    bucket: src?.bucket ?? "",
    region: src?.region ?? "",
    endpoint: src?.endpoint ?? "",
    access_key: "",
    secret_key: "",
    ftp_tls_mode: src?.ftp_tls_mode ?? "none",
    ftp_allow_self_signed: src?.ftp_allow_self_signed ?? false,
    ...initialGDrive(src),
  };
}

export default function StorageTargetFormModal({ open, editing, onClose }: Props) {
  return open ? <TargetForm key={editing?.id ?? "new"} editing={editing} onClose={onClose} /> : null;
}

function TargetForm({ editing, onClose }: Omit<Props, "open">) {
  const toast = useToast();
  const createMutation = useCreateSource();
  const updateMutation = useUpdateSource();
  const testMutation = useTestSource();

  const [form, setForm] = useState<FormState>(() => initial(editing));
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; latency_ms?: number } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEdit = !!editing;
  const isS3 = form.type === "s3";
  const isGDrive = form.type === "gdrive";
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setTestResult(null);
  }

  function changeType(type: CloudSourceType) {
    setForm((f) => ({ ...f, type, port: defaultTargetPort(type) }));
    setTestResult(null);
  }

  function handleTest() {
    setTestResult(null);
    // Đang sửa: gửi source_id để backend dùng secret đã lưu cho ô để trống
    const payload = editing ? { ...form, source_id: editing.id } : form;
    testMutation.mutate(payload, {
      onSuccess: (res) => setTestResult(res),
      onError: (err) => setTestResult({ success: false, message: errorMessage(err, "Kiểm tra thất bại") }),
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const done = () => {
      toast.success(isEdit ? `Đã cập nhật "${form.name}"` : `Đã thêm kho "${form.name}"`);
      onClose();
    };
    const onError = (err: unknown) => setSubmitError(errorMessage(err, "Lưu thất bại"));
    if (editing) updateMutation.mutate({ id: editing.id, data: form }, { onSuccess: done, onError });
    else createMutation.mutate(form, { onSuccess: done, onError });
  }

  const isValid =
    !!form.name.trim() &&
    (isGDrive
      ? isGDriveValid(form, editing)
      : isS3
      ? !!form.bucket.trim() && (isEdit || (!!form.access_key && !!form.secret_key))
      : !!form.host.trim() && !!form.username.trim() && (isEdit || !!form.password || !!form.private_key));

  const keepHint = isEdit ? "Để trống = giữ giá trị cũ" : undefined;
  const keepPlaceholder = isEdit ? "•••••• (không đổi)" : undefined;

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isSubmitting}
      title={isEdit ? "Sửa kho lưu trữ đích" : "Thêm kho lưu trữ đích"}
      description="Máy SFTP/FTP, bucket S3 hoặc Google Drive dùng làm nguồn hoặc đích khi đồng bộ file. Mật khẩu và khoá được mã hoá trước khi lưu."
      footer={
        <>
          <Button variant="ghost" icon="power" onClick={handleTest} loading={testMutation.isPending} disabled={!isValid || isSubmitting} className="mr-auto">
            Kiểm tra kết nối
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Huỷ
          </Button>
          <Button variant="primary" type="submit" form="target-form" loading={isSubmitting} disabled={!isValid}>
            {isEdit ? "Lưu thay đổi" : "Thêm kho"}
          </Button>
        </>
      }
    >
      <form id="target-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Tên" required>
          {(id) => <Input id={id} value={form.name} placeholder="VD: NAS phòng máy" onChange={(e) => set("name", e.target.value)} />}
        </Field>

        <Field label="Giao thức">
          <Tabs<CloudSourceType>
            variant="segment"
            tabs={TARGET_TYPES.map((t) => ({ key: t.value, label: t.label }))}
            active={form.type}
            onChange={isEdit ? () => undefined : changeType}
          />
        </Field>

        <TypeGuide type={form.type} />

        {isGDrive ? (
          <GDriveFields
            value={form}
            editing={editing}
            onChange={(patch) => {
              setForm((f) => ({ ...f, ...patch }));
              setTestResult(null);
            }}
          />
        ) : isS3 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Bucket" required>
                {(id) => <Input id={id} mono value={form.bucket} onChange={(e) => set("bucket", e.target.value)} />}
              </Field>
              <Field label="Region">
                {(id) => <Input id={id} mono value={form.region} placeholder="us-east-1" onChange={(e) => set("region", e.target.value)} />}
              </Field>
            </div>
            <Field label="Endpoint" hint="Để trống nếu dùng AWS S3; điền URL nếu là MinIO / S3-compatible.">
              {(id) => <Input id={id} mono value={form.endpoint} placeholder="https://minio.example.com" onChange={(e) => set("endpoint", e.target.value)} />}
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Access key" required={!isEdit} hint={keepHint}>
                {(id) => <Input id={id} mono autoComplete="off" value={form.access_key} placeholder={keepPlaceholder} onChange={(e) => set("access_key", e.target.value)} />}
              </Field>
              <Field label="Secret key" required={!isEdit} hint={keepHint}>
                {(id) => <PasswordInput id={id} autoComplete="new-password" value={form.secret_key} placeholder={keepPlaceholder} onChange={(e) => set("secret_key", e.target.value)} />}
              </Field>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-[1fr_7rem] gap-4">
              <Field label="Máy chủ" required>
                {(id) => <Input id={id} mono value={form.host} placeholder="192.168.1.20" onChange={(e) => set("host", e.target.value)} />}
              </Field>
              <Field label="Cổng">
                {(id) => (
                  <Input
                    id={id}
                    mono
                    type="number"
                    value={form.port || ""}
                    placeholder={String(defaultTargetPort(form.type))}
                    onChange={(e) => set("port", parseInt(e.target.value) || 0)}
                  />
                )}
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Tài khoản" required>
                {(id) => <Input id={id} autoComplete="off" value={form.username} onChange={(e) => set("username", e.target.value)} />}
              </Field>
              <Field label="Mật khẩu" required={!isEdit && !form.private_key} hint={keepHint}>
                {(id) => <PasswordInput id={id} autoComplete="new-password" value={form.password} placeholder={keepPlaceholder} onChange={(e) => set("password", e.target.value)} />}
              </Field>
            </div>
            {form.type === "ftp" && (
              <div className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-container px-3.5 py-3">
                <Field label="Mã hoá" hint={form.ftp_tls_mode === "none" ? "Mật khẩu và dữ liệu đi dạng rõ — chỉ dùng trong mạng nội bộ." : "Máy chủ phải bật FTPS (FileZilla Server, IIS, vsftpd ssl_enable, NAS)."}>
                  {(id) => (
                    <Select
                      id={id}
                      value={form.ftp_tls_mode}
                      onChange={(e) => {
                        const mode = e.target.value as FormState["ftp_tls_mode"];
                        // Đổi cổng mặc định theo chế độ (chỉ khi đang dùng cổng mặc định)
                        setForm((f) => ({
                          ...f,
                          ftp_tls_mode: mode,
                          port: mode === "implicit" && f.port === 21 ? 990 : mode !== "implicit" && f.port === 990 ? 21 : f.port,
                        }));
                        setTestResult(null);
                      }}
                    >
                      <option value="none">Không mã hoá (FTP thường)</option>
                      <option value="explicit">FTPS tường minh — AUTH TLS (cổng 21)</option>
                      <option value="implicit">FTPS ngầm định (cổng 990)</option>
                    </Select>
                  )}
                </Field>
                {form.ftp_tls_mode !== "none" && (
                  <Checkbox
                    checked={form.ftp_allow_self_signed}
                    onChange={(e) => set("ftp_allow_self_signed", e.target.checked)}
                    label="Chấp nhận chứng chỉ tự ký"
                    description="Cho NAS / máy chủ nội bộ không có chứng chỉ hợp lệ. Vẫn mã hoá nhưng không xác minh danh tính máy chủ."
                  />
                )}
              </div>
            )}
            {form.type === "sftp" && (
              <Field label="Private key (tuỳ chọn)" hint={isEdit ? "Để trống = giữ khoá cũ. Dùng thay cho mật khẩu." : "Dán khoá OpenSSH/PEM nếu đăng nhập bằng khoá thay cho mật khẩu."}>
                {(id) => (
                  <Textarea
                    id={id}
                    mono
                    rows={3}
                    value={form.private_key}
                    placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                    onChange={(e) => set("private_key", e.target.value)}
                  />
                )}
              </Field>
            )}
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
            <span className="flex-1 text-on-surface break-words">{testResult.message}</span>
            {testResult.latency_ms !== undefined && <span className="text-body-sm text-on-surface-variant tabular-nums">{testResult.latency_ms} ms</span>}
          </div>
        )}

        {submitError && <ErrorState variant="inline" title="Không lưu được" message={submitError} />}
      </form>
    </Modal>
  );
}

/** Dùng giao thức này cho loại máy nào + ví dụ điền */
function TypeGuide({ type }: { type: CloudSourceType }) {
  const g = TARGET_TYPE_GUIDE[type];
  return (
    <details className="group rounded-lg border border-outline-variant bg-surface-container px-3.5 py-3 text-body-sm -mt-1">
      <summary className="flex items-start gap-2 cursor-pointer list-none text-on-surface-variant [&::-webkit-details-marker]:hidden">
        <Icon name="info" size={18} className="text-primary mt-px shrink-0" />
        <span className="flex-1">{g.summary}</span>
        <Icon name="expand_more" size={18} className="text-outline shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3 pl-[26px] flex flex-col gap-2.5">
        <div>
          <p className="text-label-md text-on-surface mb-1">Dùng được với</p>
          <ul className="flex flex-col gap-1 text-on-surface-variant">
            {g.servers.map((s) => (
              <li key={s} className="flex gap-1.5">
                <span className="text-outline">•</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-label-md text-on-surface mb-1">Ví dụ</p>
          <p className="font-mono text-on-surface-variant break-words">{g.example}</p>
        </div>
        {g.note && (
          <p className="flex items-start gap-1.5 text-warning">
            <Icon name="lightbulb" size={16} className="mt-px shrink-0" />
            {g.note}
          </p>
        )}
      </div>
    </details>
  );
}
