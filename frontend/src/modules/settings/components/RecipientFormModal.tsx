import { FormEvent, useState } from "react";
import { EmailRecipient } from "../../../services/settingsApi";
import { useCreateRecipient, useUpdateRecipient } from "../hooks/useSettings";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import { Checkbox, Field, Input } from "../../../shared/components/Field";
import { ErrorState } from "../../../shared/components/States";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { NOTIFICATION_TYPES, NotificationKey } from "./NotificationsTab";

interface Props {
  open: boolean;
  editing: EmailRecipient | null;
  onClose: () => void;
}

export default function RecipientFormModal(props: Props) {
  return props.open ? <RecipientForm key={props.editing?.id ?? "new"} {...props} /> : null;
}

function RecipientForm({ editing, onClose }: Props) {
  const toast = useToast();
  const createMutation = useCreateRecipient();
  const updateMutation = useUpdateRecipient();
  const [email, setEmail] = useState(editing?.email ?? "");
  const [name, setName] = useState(editing?.name ?? "");
  const [flags, setFlags] = useState<Record<NotificationKey, boolean>>({
    notifyOnBackupSuccess: editing?.notifyOnBackupSuccess ?? false,
    notifyOnBackupFailure: editing?.notifyOnBackupFailure ?? true,
    notifyOnRestoreSuccess: editing?.notifyOnRestoreSuccess ?? false,
    notifyOnRestoreFailure: editing?.notifyOnRestoreFailure ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const isSaving = createMutation.isPending || updateMutation.isPending;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const data = { email: email.trim(), name: name.trim() || undefined, ...flags };
    const done = () => {
      toast.success(editing ? "Đã cập nhật người nhận" : `Đã thêm ${data.email}`);
      onClose();
    };
    const onError = (err: unknown) => setError(errorMessage(err, "Lưu thất bại"));
    if (editing) updateMutation.mutate({ id: editing.id, data }, { onSuccess: done, onError });
    else createMutation.mutate(data, { onSuccess: done, onError });
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isSaving}
      size="sm"
      title={editing ? "Sửa người nhận" : "Thêm người nhận"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Huỷ
          </Button>
          <Button variant="primary" type="submit" form="recipient-form" loading={isSaving} disabled={!email.includes("@")}>
            {editing ? "Lưu" : "Thêm"}
          </Button>
        </>
      }
    >
      <form id="recipient-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Email" required>
          {(id) => <Input id={id} type="email" value={email} placeholder="admin@congty.vn" onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="Tên hiển thị">
          {(id) => <Input id={id} value={name} placeholder="VD: Nhóm vận hành" onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Nhận các thông báo">
          <div className="flex flex-col gap-2">
            {NOTIFICATION_TYPES.map((t) => (
              <Checkbox key={t.key} label={t.label} checked={flags[t.key]} onChange={(e) => setFlags((f) => ({ ...f, [t.key]: e.target.checked }))} />
            ))}
          </div>
        </Field>
        {error && <ErrorState variant="inline" title="Không lưu được" message={error} />}
      </form>
    </Modal>
  );
}
