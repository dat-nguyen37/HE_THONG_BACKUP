import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import PageHeader from "../../../shared/components/PageHeader";
import Button from "../../../shared/components/Button";
import StatusBadge from "../../../shared/components/StatusBadge";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import { ErrorState, Skeleton } from "../../../shared/components/States";
import { useBackup, useBackupProgress, useCancelBackup, useCreateBackup } from "../hooks/useBackups";
import BackupRunningView from "../components/BackupRunningView";
import BackupResultView from "../components/BackupResultView";
import { isInProgress } from "../../../shared/constants/status";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";

const BACK = { to: "/backups", label: "Sao lưu & Đồng bộ" };

export default function BackupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();

  const backupQuery = useBackup(id!);
  const backup = backupQuery.data;
  const running = isInProgress(backup?.status);
  // progress = null → backend đã xong/lỗi → lấy trạng thái cuối từ DB
  const progressQuery = useBackupProgress(id!, running, () => backupQuery.refetch());
  const cancelMutation = useCancelBackup();
  const retryMutation = useCreateBackup();

  async function handleCancel() {
    if (!id) return;
    const ok = await confirm({
      title: "Huỷ sao lưu đang chạy?",
      message: "Tiến trình dump sẽ bị dừng và file tạm được xoá. Có thể chạy lại bất cứ lúc nào.",
      confirmLabel: "Huỷ sao lưu",
      cancelLabel: "Tiếp tục chạy",
    });
    if (!ok) return;
    cancelMutation.mutate(id, {
      onSuccess: () => {
        toast.info("Đã yêu cầu huỷ sao lưu");
        backupQuery.refetch();
      },
      onError: (err) => toast.error(errorMessage(err, "Không huỷ được")),
    });
  }

  function handleRetry() {
    if (!backup) return;
    retryMutation.mutate(backup.connectionId, {
      onSuccess: (res) => navigate(`/backups/${res.id}`),
      onError: (err) => toast.error(errorMessage(err, "Không bắt đầu được sao lưu")),
    });
  }

  if (backupQuery.isPending) {
    return (
      <DashboardLayout title="Sao lưu & Đồng bộ">
        <div className="flex flex-col gap-5">
          <PageHeader back={BACK} />
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-56 w-full rounded-lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (backupQuery.isError || !backup) {
    return (
      <DashboardLayout title="Sao lưu & Đồng bộ">
        <PageHeader back={BACK} />
        <ErrorState title="Không tìm thấy bản sao lưu" message={errorMessage(backupQuery.error, "")} onRetry={() => backupQuery.refetch()} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Sao lưu & Đồng bộ">
      <div className="flex flex-col gap-5 max-w-5xl">
        <PageHeader
          back={BACK}
          title={
            <span className="flex flex-wrap items-center gap-3">
              Sao lưu {backup.connectionName}
              <StatusBadge status={progressQuery.data?.status ?? backup.status} />
            </span>
          }
          description={<DbTypeTag type={backup.connectionType} />}
          actions={
            canWrite &&
            (backup.status === "failed" || backup.status === "cancelled") && (
              <Button variant="primary" icon="refresh" onClick={handleRetry} loading={retryMutation.isPending}>
                Chạy lại
              </Button>
            )
          }
        />

        {running ? (
          <BackupRunningView
            backup={backup}
            progress={progressQuery.data ?? null}
            onCancel={handleCancel}
            isCancelling={cancelMutation.isPending}
            canCancel={canWrite}
          />
        ) : (
          <BackupResultView backup={backup} />
        )}
      </div>
    </DashboardLayout>
  );
}
