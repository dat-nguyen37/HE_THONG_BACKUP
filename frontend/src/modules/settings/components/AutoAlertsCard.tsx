import { FormEvent, useEffect, useState } from "react";
import { useNotificationPreferences, useUpdateNotificationPreferences } from "../hooks/useSettings";
import Card, { CardHeader } from "../../../shared/components/Card";
import Button from "../../../shared/components/Button";
import { Field, Input } from "../../../shared/components/Field";
import { Skeleton } from "../../../shared/components/States";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";

/** Ngưỡng cảnh báo tự động — backend kiểm tra mỗi giờ (alert-check-scheduler) */
export default function AutoAlertsCard() {
  const toast = useToast();
  const canWrite = useCanWrite();
  const prefsQuery = useNotificationPreferences();
  const updatePrefs = useUpdateNotificationPreferences();
  const [days, setDays] = useState("");
  const [percent, setPercent] = useState("");
  const [maxEmails, setMaxEmails] = useState("");

  const prefs = prefsQuery.data;
  useEffect(() => {
    if (!prefs) return;
    setDays(String(prefs.missingBackupDays ?? 7));
    setPercent(String(prefs.storageWarningPercent ?? 80));
    setMaxEmails(String(prefs.maxEmailsPerHour ?? 10));
  }, [prefs]);

  const d = Number(days);
  const p = Number(percent);
  const m = Number(maxEmails);
  const maxValid = maxEmails !== "" && Number.isInteger(m) && m >= 1 && m <= 100;
  const valid = days !== "" && percent !== "" && Number.isInteger(d) && d >= 0 && d <= 365 && Number.isInteger(p) && p >= 0 && p <= 100 && maxValid;
  const dirty = !!prefs && (d !== prefs.missingBackupDays || p !== prefs.storageWarningPercent || m !== prefs.maxEmailsPerHour);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    updatePrefs.mutate(
      { missingBackupDays: d, storageWarningPercent: p, maxEmailsPerHour: m },
      {
        onSuccess: () => toast.success("Đã lưu"),
        onError: (err) => toast.error(errorMessage(err, "Không lưu được")),
      },
    );
  }

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader icon="notification_important" title="Ngưỡng & giới hạn" description="Cảnh báo tự động được kiểm tra mỗi giờ và hiện ở trang Cảnh báo (nhập 0 để tắt)." />
      {!prefs ? (
        <Skeleton className="h-36 w-full" />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field
            label="CSDL lâu chưa sao lưu (ngày)"
            hint={d > 0 ? `Cảnh báo khi một CSDL không có bản sao lưu thành công trong ${d} ngày.` : "Đang tắt."}
            error={days !== "" && !(Number.isInteger(d) && d >= 0 && d <= 365) ? "Từ 0 đến 365" : null}
          >
            {(id) => <Input id={id} type="number" min={0} max={365} value={days} disabled={!canWrite} onChange={(e) => setDays(e.target.value)} />}
          </Field>
          <Field
            label="Kho lưu trữ sắp đầy (%)"
            hint={p > 0 ? `Cảnh báo khi bản sao lưu chiếm quá ${p}% hạn mức (tối đa 1 lần/ngày).` : "Đang tắt."}
            error={percent !== "" && !(Number.isInteger(p) && p >= 0 && p <= 100) ? "Từ 0 đến 100" : null}
          >
            {(id) => <Input id={id} type="number" min={0} max={100} value={percent} disabled={!canWrite} onChange={(e) => setPercent(e.target.value)} />}
          </Field>
          <Field
            label="Tối đa email thông báo mỗi giờ"
            hint="Vượt mức thì bỏ qua; email kế tiếp ghi rõ số thông báo đã bỏ qua. Cảnh báo trong ứng dụng không bị giới hạn."
            error={maxEmails !== "" && !maxValid ? "Từ 1 đến 100" : null}
          >
            {(id) => <Input id={id} type="number" min={1} max={100} value={maxEmails} disabled={!canWrite} onChange={(e) => setMaxEmails(e.target.value)} />}
          </Field>
          {canWrite && (
            <Button type="submit" variant="primary" className="self-end" loading={updatePrefs.isPending} disabled={!valid || !dirty}>
              Lưu
            </Button>
          )}
        </form>
      )}
    </Card>
  );
}
