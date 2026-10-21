import { useState } from "react";
import { EmailRecipient } from "../../../services/settingsApi";
import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
  useRecipients,
  useToggleRecipient,
  useDeleteRecipient,
} from "../hooks/useSettings";
import RecipientFormModal from "./RecipientFormModal";
import AutoAlertsCard from "./AutoAlertsCard";
import Card, { CardHeader } from "../../../shared/components/Card";
import Button, { IconButton } from "../../../shared/components/Button";
import { Switch } from "../../../shared/components/Field";
import { Badge } from "../../../shared/components/StatusBadge";
import { EmptyState, ErrorState, Skeleton } from "../../../shared/components/States";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";

export type NotificationKey = "notifyOnBackupSuccess" | "notifyOnBackupFailure" | "notifyOnRestoreSuccess" | "notifyOnRestoreFailure";

export const NOTIFICATION_TYPES: { key: NotificationKey; label: string; short: string; tone: "success" | "error" }[] = [
  { key: "notifyOnBackupFailure", label: "Sao lưu thất bại", short: "Sao lưu lỗi", tone: "error" },
  { key: "notifyOnRestoreFailure", label: "Khôi phục thất bại", short: "Khôi phục lỗi", tone: "error" },
  { key: "notifyOnBackupSuccess", label: "Sao lưu thành công", short: "Sao lưu OK", tone: "success" },
  { key: "notifyOnRestoreSuccess", label: "Khôi phục thành công", short: "Khôi phục OK", tone: "success" },
];

/**
 * Hai lớp: công tắc chung (tắt = không ai nhận loại đó) và lựa chọn của từng người nhận.
 * Backend chỉ gửi khi cả hai đều bật.
 */
export default function NotificationsTab() {
  const toast = useToast();
  const confirm = useConfirm();
  const canWrite = useCanWrite();
  const prefsQuery = useNotificationPreferences();
  const updatePrefs = useUpdateNotificationPreferences();
  const recipientsQuery = useRecipients();
  const toggleRecipient = useToggleRecipient();
  const deleteRecipient = useDeleteRecipient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EmailRecipient | null>(null);

  const prefs = prefsQuery.data;
  const recipients = recipientsQuery.data;

  function togglePref(key: NotificationKey | "notifyOnScheduleMissed", value: boolean) {
    updatePrefs.mutate({ [key]: value }, { onError: (err) => toast.error(errorMessage(err, "Không lưu được")) });
  }

  async function handleDelete(r: EmailRecipient) {
    const ok = await confirm({ title: "Xoá người nhận?", message: `${r.email} sẽ không nhận thông báo nữa.`, confirmLabel: "Xoá" });
    if (!ok) return;
    deleteRecipient.mutate(r.id, {
      onSuccess: () => toast.success(`Đã xoá ${r.email}`),
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-4 items-start">
      <div className="flex flex-col gap-4 min-w-0">
      <Card className="flex flex-col gap-4">
        <CardHeader title="Loại thông báo" description="Tắt ở đây thì không ai nhận loại thông báo đó, bất kể lựa chọn của từng người." />
        {prefsQuery.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : prefsQuery.isError || !prefs ? (
          <ErrorState variant="inline" message={errorMessage(prefsQuery.error)} onRetry={() => prefsQuery.refetch()} />
        ) : (
          <div className="flex flex-col gap-4">
            {NOTIFICATION_TYPES.map((t) => (
              <Switch key={t.key} checked={!!prefs[t.key]} onChange={(v) => togglePref(t.key, v)} label={t.label} disabled={!canWrite || updatePrefs.isPending} />
            ))}
            <div className="flex flex-col gap-1">
              <Switch
                checked={!!prefs.notifyOnScheduleMissed}
                onChange={(v) => togglePref("notifyOnScheduleMissed", v)}
                label="Lịch chạy bị lỡ"
                disabled={!canWrite || updatePrefs.isPending}
              />
              <p className="text-body-sm text-on-surface-variant">
                Lịch đến giờ mà trễ quá 5 phút (backend ngừng/quá tải) — vẫn chạy bù. Gửi tới người đang nhận "Sao lưu thất bại".
              </p>
            </div>
          </div>
        )}
      </Card>
      <AutoAlertsCard />
      </div>

      <Card flush className="overflow-hidden">
        <CardHeader
          className="px-5 pt-4 pb-3"
          title="Người nhận"
          description={recipients ? `${recipients.length} người nhận · cần cấu hình SMTP ở tab Email` : undefined}
          actions={
            canWrite && (
              <Button
                size="sm"
                variant="primary"
                icon="add"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                Thêm
              </Button>
            )
          }
        />
        {recipientsQuery.isPending ? (
          <Skeleton className="h-32 mx-5 mb-5" />
        ) : recipientsQuery.isError || !recipients ? (
          <ErrorState variant="inline" className="mx-5 mb-5" message={errorMessage(recipientsQuery.error)} onRetry={() => recipientsQuery.refetch()} />
        ) : recipients.length === 0 ? (
          <EmptyState compact icon="mail" title="Chưa có người nhận" description="Thêm email để nhận thông báo khi sao lưu hoặc khôi phục thất bại." className="border-t border-outline-variant" />
        ) : (
          <ul className="border-t border-outline-variant divide-y divide-outline-variant">
            {recipients.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="flex-1 min-w-[200px]">
                  <p className="text-body-md text-on-surface truncate">{r.name || r.email}</p>
                  {r.name && <p className="text-body-sm text-on-surface-variant truncate">{r.email}</p>}
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {NOTIFICATION_TYPES.filter((t) => r[t.key]).map((t) => (
                      <Badge key={t.key} tone={r.isActive ? t.tone : "neutral"}>
                        {t.short}
                      </Badge>
                    ))}
                    {NOTIFICATION_TYPES.every((t) => !r[t.key]) && <span className="text-body-sm text-outline">Không nhận loại nào</span>}
                  </div>
                </div>
                {canWrite && (
                  <div className="flex items-center gap-1">
                    <Switch
                      checked={r.isActive}
                      ariaLabel={r.isActive ? `Tạm dừng gửi cho ${r.email}` : `Bật gửi cho ${r.email}`}
                      onChange={() => toggleRecipient.mutate(r.id, { onError: (err) => toast.error(errorMessage(err, "Không đổi được")) })}
                    />
                    <IconButton
                      icon="edit"
                      label={`Sửa ${r.email}`}
                      size="sm"
                      onClick={() => {
                        setEditing(r);
                        setFormOpen(true);
                      }}
                    />
                    <IconButton icon="delete" label={`Xoá ${r.email}`} size="sm" variant="danger" onClick={() => handleDelete(r)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <RecipientFormModal open={formOpen} editing={editing} onClose={() => setFormOpen(false)} />
    </div>
  );
}
