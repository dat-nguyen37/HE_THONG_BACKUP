import { FormEvent, useState } from "react";
import { Connection } from "../../../services/connectionsApi";
import { RetentionConfig } from "../../../services/retentionApi";
import { useCreateRetention, useUpdateRetention } from "../hooks/useFiles";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import { Checkbox, Field, Input, Select } from "../../../shared/components/Field";
import { ErrorState } from "../../../shared/components/States";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { RETENTION_FILE_TYPES } from "../constants";

interface Props {
  open: boolean;
  editing: RetentionConfig | null;
  connections: Connection[];
  onClose: () => void;
}

export default function RetentionFormModal(props: Props) {
  return props.open ? <RetentionForm key={props.editing?.id ?? "new"} {...props} /> : null;
}

function RetentionForm({ editing, connections, onClose }: Props) {
  const toast = useToast();
  const createMutation = useCreateRetention();
  const updateMutation = useUpdateRetention();
  const [connectionId, setConnectionId] = useState(editing?.connectionId ?? connections[0]?.id ?? "");
  const [name, setName] = useState(editing?.name ?? "");
  const [days, setDays] = useState(editing?.retentionDays ?? 30);
  /** Rỗng = mọi loại file */
  const [types, setTypes] = useState<string[]>((editing?.fileTypes ?? []).filter((t) => t !== "*"));
  const [error, setError] = useState<string | null>(null);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  function toggleType(t: string) {
    setTypes((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const fileTypes = types.length ? types : ["*"];
    const done = () => {
      toast.success(editing ? `Đã cập nhật "${name}"` : `Đã thêm quy tắc "${name}"`);
      onClose();
    };
    const onError = (err: unknown) => setError(errorMessage(err, "Lưu thất bại"));
    if (editing) updateMutation.mutate({ id: editing.id, data: { name: name.trim(), retentionDays: days, fileTypes } }, { onSuccess: done, onError });
    else createMutation.mutate({ connectionId, name: name.trim(), retentionDays: days, fileTypes }, { onSuccess: done, onError });
  }

  const isValid = !!connectionId && !!name.trim() && days >= 1;

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isSaving}
      title={editing ? "Sửa quy tắc lưu giữ" : "Thêm quy tắc lưu giữ"}
      description="Bản sao lưu cũ hơn số ngày cấu hình sẽ tự bị xoá khỏi MinIO. Mỗi CSDL luôn giữ lại vài bản mới nhất (mặc định 3)."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Huỷ
          </Button>
          <Button variant="primary" type="submit" form="retention-form" loading={isSaving} disabled={!isValid}>
            {editing ? "Lưu thay đổi" : "Thêm quy tắc"}
          </Button>
        </>
      }
    >
      <form id="retention-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="CSDL" required hint={editing ? "Không đổi được CSDL của quy tắc đã tạo" : undefined}>
          {(id) => (
            <Select id={id} value={connectionId} disabled={!!editing} onChange={(e) => setConnectionId(e.target.value)}>
              {connections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="grid grid-cols-[1fr_8rem] gap-4">
          <Field label="Tên quy tắc" required>
            {(id) => <Input id={id} value={name} placeholder="VD: Giữ 30 ngày" onChange={(e) => setName(e.target.value)} />}
          </Field>
          <Field label="Giữ (ngày)" required>
            {(id) => <Input id={id} type="number" min={1} max={3650} value={days || ""} onChange={(e) => setDays(parseInt(e.target.value) || 0)} />}
          </Field>
        </div>
        <Field label="Áp dụng cho" hint="Không chọn = mọi loại file">
          <div className="grid grid-cols-2 gap-2">
            {RETENTION_FILE_TYPES.map((t) => (
              <Checkbox
                key={t.value}
                checked={types.includes(t.value)}
                onChange={() => toggleType(t.value)}
                label={<span className="font-mono">{t.label}</span>}
                description={t.hint}
              />
            ))}
          </div>
        </Field>
        {error && <ErrorState variant="inline" title="Không lưu được" message={error} />}
      </form>
    </Modal>
  );
}
