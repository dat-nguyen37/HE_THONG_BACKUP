import { FormEvent, useState } from "react";
import { Connection, CreateConnectionDTO, DatabaseType, TestConnectionResult } from "../../../shared/types";
import { useCreateConnection, useUpdateConnection, useTestConnection } from "../hooks/useConnections";
import { DB_TYPES, EMPTY_FORM, defaultPort } from "../constants";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import Tabs from "../../../shared/components/Tabs";
import { Field, Input, PasswordInput, Select } from "../../../shared/components/Field";
import { ErrorState } from "../../../shared/components/States";
import Icon from "../../../shared/components/Icon";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { cn } from "../../../shared/utils/cn";

interface Props {
  open: boolean;
  /** null = thêm mới */
  editingConnection: Connection | null;
  onClose: () => void;
}

type Mode = "fields" | "uri";

function initialForm(conn: Connection | null): CreateConnectionDTO {
  if (!conn) return EMPTY_FORM;
  return {
    name: conn.name,
    type: conn.type,
    host: conn.host,
    port: conn.port,
    username: conn.username,
    password: "",
    databaseName: conn.databaseName,
    uri: conn.uri || "",
  };
}

export default function ConnectionFormModal({ open, editingConnection, onClose }: Props) {
  // Key theo kết nối đang sửa → mở lại form luôn bắt đầu từ dữ liệu đúng
  return open ? <ConnectionForm key={editingConnection?.id ?? "new"} editingConnection={editingConnection} onClose={onClose} /> : null;
}

function ConnectionForm({ editingConnection, onClose }: Omit<Props, "open">) {
  const toast = useToast();
  const createMutation = useCreateConnection();
  const updateMutation = useUpdateConnection();
  const testMutation = useTestConnection();

  const [form, setForm] = useState<CreateConnectionDTO>(() => initialForm(editingConnection));
  const [mode, setMode] = useState<Mode>(editingConnection?.uri ? "uri" : "fields");
  const [testResult, setTestResult] = useState<TestConnectionResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEdit = !!editingConnection;
  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isUri = form.type === "mongodb" && mode === "uri";

  function set<K extends keyof CreateConnectionDTO>(key: K, value: CreateConnectionDTO[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setTestResult(null);
  }

  function handleTypeChange(type: DatabaseType) {
    setForm((f) => ({ ...f, type, port: defaultPort(type), uri: "" }));
    setMode("fields");
    setTestResult(null);
  }

  /** Dán URI MongoDB → tự điền host, tài khoản, mật khẩu, tên DB */
  function handleUriChange(uri: string) {
    try {
      if (uri.startsWith("mongodb+srv://") || uri.startsWith("mongodb://")) {
        const url = new URL(uri);
        setForm((f) => ({
          ...f,
          uri,
          host: url.hostname,
          port: 27017,
          username: decodeURIComponent(url.username) || f.username,
          password: decodeURIComponent(url.password) || f.password,
          databaseName: url.pathname.replace("/", "") || f.databaseName,
        }));
        setTestResult(null);
        return;
      }
    } catch {
      // URI chưa hoàn chỉnh — giữ nguyên chuỗi đang gõ
    }
    set("uri", uri);
  }

  function payload(): CreateConnectionDTO {
    const data: any = {
      ...form,
      port: form.port || defaultPort(form.type),
      uri: isUri ? form.uri : undefined,
    };
    if (!data.password) delete data.password;
    return data;
  }

  function handleTest() {
    setTestResult(null);
    testMutation.mutate(payload(), {
      onSuccess: (res) => setTestResult(res),
      onError: (err) => setTestResult({ success: false, message: errorMessage(err, "Kiểm tra thất bại") }),
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const onError = (err: unknown) => setSubmitError(errorMessage(err, "Lưu thất bại"));
    if (isEdit) {
      updateMutation.mutate(
        { id: editingConnection!.id, data: payload() },
        {
          onSuccess: () => {
            toast.success(`Đã cập nhật kết nối "${form.name}"`);
            onClose();
          },
          onError,
        },
      );
    } else {
      createMutation.mutate(payload(), {
        onSuccess: () => {
          toast.success(`Đã thêm kết nối "${form.name}"`);
          onClose();
        },
        onError,
      });
    }
  }

  const isValid =
    !!form.name.trim() &&
    (isUri ? !!form.uri : !!form.host.trim() && !!form.username.trim()) &&
    !!form.databaseName.trim() &&
    (isEdit || !!form.password || isUri);

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isSubmitting}
      size="md"
      title={isEdit ? "Sửa kết nối" : "Thêm kết nối CSDL"}
      description={isEdit ? editingConnection!.name : "Mật khẩu được mã hoá AES-256-GCM trước khi lưu."}
      footer={
        <>
          <Button variant="ghost" icon="power" onClick={handleTest} loading={testMutation.isPending} disabled={!isValid || isSubmitting} className="mr-auto">
            Kiểm tra kết nối
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Huỷ
          </Button>
          <Button variant="primary" type="submit" form="connection-form" loading={isSubmitting} disabled={!isValid}>
            {isEdit ? "Lưu thay đổi" : "Thêm kết nối"}
          </Button>
        </>
      }
    >
      <form id="connection-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Tên kết nối" required>
            {(id) => <Input id={id} value={form.name} placeholder="VD: ERP Production" onChange={(e) => set("name", e.target.value)} />}
          </Field>
          <Field label="Loại CSDL" required>
            {(id) => (
              <Select id={id} value={form.type} onChange={(e) => handleTypeChange(e.target.value as DatabaseType)}>
                {DB_TYPES.map((db) => (
                  <option key={db.value} value={db.value}>
                    {db.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        {form.type === "mongodb" && (
          <Tabs<Mode>
            variant="segment"
            tabs={[
              { key: "fields", label: "Host / Port" },
              { key: "uri", label: "URI (MongoDB Atlas)" },
            ]}
            active={mode}
            onChange={(m) => {
              setMode(m);
              setTestResult(null);
            }}
          />
        )}

        {isUri ? (
          <Field label="Connection URI" required hint="Dán connection string; host, tài khoản và tên DB được điền tự động.">
            {(id) => (
              <Input
                id={id}
                mono
                value={form.uri || ""}
                placeholder="mongodb+srv://user:password@cluster0.xxxxx.mongodb.net/dbname"
                onChange={(e) => handleUriChange(e.target.value)}
              />
            )}
          </Field>
        ) : (
          <>
            <div className="grid grid-cols-[1fr_7rem] gap-4">
              <Field label="Host" required>
                {(id) => <Input id={id} mono value={form.host} placeholder="10.0.0.5" onChange={(e) => set("host", e.target.value)} />}
              </Field>
              <Field label="Port">
                {(id) => (
                  <Input
                    id={id}
                    mono
                    type="number"
                    inputMode="numeric"
                    value={form.port || ""}
                    placeholder={String(defaultPort(form.type))}
                    onChange={(e) => set("port", parseInt(e.target.value) || 0)}
                  />
                )}
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Tài khoản" required>
                {(id) => <Input id={id} value={form.username} autoComplete="off" onChange={(e) => set("username", e.target.value)} />}
              </Field>
              <Field label="Mật khẩu" required={!isEdit} hint={isEdit ? "Để trống = giữ mật khẩu cũ" : undefined}>
                {(id) => (
                  <PasswordInput
                    id={id}
                    value={form.password}
                    autoComplete="new-password"
                    placeholder={isEdit ? "•••••• (không đổi)" : undefined}
                    onChange={(e) => set("password", e.target.value)}
                  />
                )}
              </Field>
            </div>
          </>
        )}

        <Field label="Tên CSDL" required>
          {(id) => <Input id={id} mono value={form.databaseName} placeholder="erp_db" onChange={(e) => set("databaseName", e.target.value)} />}
        </Field>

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
            {testResult.latencyMs !== undefined && <span className="text-body-sm text-on-surface-variant tabular-nums">{testResult.latencyMs} ms</span>}
          </div>
        )}

        {submitError && <ErrorState variant="inline" title="Không lưu được" message={submitError} />}
      </form>
    </Modal>
  );
}
