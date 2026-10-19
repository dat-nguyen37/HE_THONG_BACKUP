import { Link, useParams } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import PageHeader from "../../../shared/components/PageHeader";
import Card, { CardHeader, InfoItem } from "../../../shared/components/Card";
import Button from "../../../shared/components/Button";
import StatusBadge from "../../../shared/components/StatusBadge";
import Stepper from "../../../shared/components/Stepper";
import LogViewer from "../../../shared/components/LogViewer";
import Icon from "../../../shared/components/Icon";
import { ErrorState, ProgressBar, Skeleton } from "../../../shared/components/States";
import { useRestore, useRestoreProgress, useRestoreLogs, useCancelRestore } from "../hooks/useRestores";
import { RESTORE_STAGES, canCancelRestore } from "../constants";
import { isInProgress } from "../../../shared/constants/status";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatDuration, formatTime, formatTimestamp } from "../../../shared/utils/format";

const BACK = { to: "/restores", label: "Khôi phục" };

export default function RestoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();

  const restoreQuery = useRestore(id!);
  const restore = restoreQuery.data;
  const running = isInProgress(restore?.status);
  const progressQuery = useRestoreProgress(id!, running);
  const logsQuery = useRestoreLogs(id!, running);
  const cancelMutation = useCancelRestore();

  async function handleCancel() {
    if (!id) return;
    const ok = await confirm({
      title: "Huỷ khôi phục?",
      message: "CSDL đích chưa bị ghi đè ở bước hiện tại. Huỷ sẽ dừng tiến trình và dọn file tạm.",
      confirmLabel: "Huỷ khôi phục",
      cancelLabel: "Tiếp tục",
    });
    if (!ok) return;
    cancelMutation.mutate(id, {
      onSuccess: () => {
        toast.info("Đã yêu cầu huỷ khôi phục");
        restoreQuery.refetch();
      },
      onError: (err) => toast.error(errorMessage(err, "Không huỷ được")),
    });
  }

  if (restoreQuery.isPending) {
    return (
      <DashboardLayout title="Khôi phục">
        <div className="flex flex-col gap-5">
          <PageHeader back={BACK} />
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (restoreQuery.isError || !restore) {
    return (
      <DashboardLayout title="Khôi phục">
        <PageHeader back={BACK} />
        <ErrorState title="Không tìm thấy lượt khôi phục" message={errorMessage(restoreQuery.error, "")} onRetry={() => restoreQuery.refetch()} />
      </DashboardLayout>
    );
  }

  const status = progressQuery.data?.status ?? restore.status;
  const stage = progressQuery.data?.currentStage ?? restore.currentStage ?? status;
  const stageIndex = Math.max(0, RESTORE_STAGES.findIndex((s) => s.key === stage));
  const currentStep = status === "completed" ? RESTORE_STAGES.length : stageIndex;
  const failed = status === "failed" || status === "cancelled";
  const logs = (logsQuery.data ?? []).map((l) => ({ text: l.message, level: l.level, time: formatTime(l.createdAt) }));

  return (
    <DashboardLayout title="Khôi phục">
      <div className="flex flex-col gap-5 max-w-5xl">
        <PageHeader
          back={BACK}
          title={
            <span className="flex flex-wrap items-center gap-3">
              Khôi phục <span className="font-mono">{restore.targetDatabaseName}</span>
              <StatusBadge status={status} />
            </span>
          }
          description={`Từ ${restore.sourceConnectionName} → ${restore.targetConnectionName}`}
          actions={
            canWrite &&
            running && (
              <Button
                variant="danger"
                icon="stop_circle"
                onClick={handleCancel}
                loading={cancelMutation.isPending}
                disabled={!canCancelRestore(status)}
                title={!canCancelRestore(status) ? "Đang ghi vào CSDL đích — không thể huỷ giữa chừng" : undefined}
              >
                Huỷ khôi phục
              </Button>
            )
          }
        />

        <Card className="flex flex-col gap-6">
          <Stepper steps={RESTORE_STAGES} current={currentStep} failed={failed} />
          {running && (
            <ProgressBar
              value={progressQuery.data?.progress ?? restore.progress}
              showValue
              label={progressQuery.data?.estimatedRemainingMs ? `Còn khoảng ${formatDuration(progressQuery.data.estimatedRemainingMs)}` : "Đang chạy…"}
            />
          )}
          {status === "failed" && <ErrorState variant="inline" title="Khôi phục thất bại" message={restore.errorMessage ?? undefined} />}
          {status === "completed" && (
            <div className="flex items-center gap-2.5 rounded-md border border-success/30 bg-success/10 px-4 py-3 text-body-md text-on-surface">
              <Icon name="check_circle" size={20} className="text-success" />
              Đã khôi phục xong <span className="font-mono">{restore.targetDatabaseName}</span> trong {formatDuration(restore.durationMs)}.
            </div>
          )}

          <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-4 pt-4 border-t border-outline-variant">
            <InfoItem label="Bản sao lưu" mono className="col-span-2">
              {restore.backupFilename}
            </InfoItem>
            <InfoItem label="Bắt đầu">{formatTimestamp(restore.startedAt ?? restore.createdAt)}</InfoItem>
            <InfoItem label="Kết thúc">{running ? "Đang chạy…" : formatTimestamp(restore.completedAt)}</InfoItem>
            <InfoItem label="Snapshot an toàn" className="col-span-2">
              {restore.safetySnapshotCreated && restore.safetySnapshotId ? (
                <Link to={`/files/${restore.safetySnapshotId}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                  <Icon name="verified_user" size={16} />
                  Xem snapshot (dùng để quay lại nếu cần)
                </Link>
              ) : restore.safetySnapshotCreated ? (
                "Đã tạo"
              ) : status === "completed" ? (
                "Không cần (CSDL đích chưa tồn tại)"
              ) : (
                "Chưa tạo"
              )}
            </InfoItem>
          </dl>
        </Card>

        <div className="flex flex-col gap-2">
          <CardHeader title="Nhật ký" />
          <LogViewer lines={logs} follow={running} maxHeight={420} emptyText="Chưa có nhật ký" />
        </div>
      </div>
    </DashboardLayout>
  );
}
