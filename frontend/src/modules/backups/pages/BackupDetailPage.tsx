import { useParams, useNavigate, Link } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  useBackup,
  useBackupProgress,
  useCancelBackup,
  useCreateBackup,
} from "../hooks/useBackups";
import { RUNNING_STATUSES } from "../constants";
import BackupRunningView from "../components/BackupRunningView";
import BackupResultView from "../components/BackupResultView";
import DetailSkeleton from "../components/DetailSkeleton";

export default function BackupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Poll backup status khi đang running để catch trạng thái cuối
  const backupQuery = useBackup(id!);
  const isRunning =
    backupQuery.data &&
    RUNNING_STATUSES.includes(backupQuery.data.status);

  // Khi progress = null (backend đã done/fail & xóa khỏi activeBackups),
  // refetch backup ngay để lấy trạng thái thật từ DB
  const progressQuery = useBackupProgress(
    id!,
    isRunning ?? false,
    () => backupQuery.refetch(),
  );
  const cancelMutation = useCancelBackup();
  const retryMutation = useCreateBackup();

  const backup = backupQuery.data;

  function handleCancel() {
    if (!id) return;
    cancelMutation.mutate(id, {
      onSuccess: () => backupQuery.refetch(),
    });
  }

  function handleRetry() {
    if (!backup) return;
    retryMutation.mutate(backup.connectionId, {
      onSuccess: (res) => navigate(`/backups/${res.id}`),
    });
  }

  if (backupQuery.isPending) {
    return (
      <DashboardLayout>
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (backupQuery.error || !backup) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="text-on-surface-variant mb-4">
            {backupQuery.error?.message || "Backup not found"}
          </p>
          <Link to="/backups" className="text-primary hover:underline">
            Back to backups
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const title = isRunning
    ? `Backup ${progressQuery.data?.progress || backup.progress}%`
    : backup.status === "completed"
      ? "Backup Successful"
      : "Backup Failed";

  return (
    <DashboardLayout title={title}>
      <div className="max-w-3xl">
        {/* Back button */}
        <button
          onClick={() => navigate("/backups")}
          className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface mb-6 transition-colors"
        >
          <span className="material-symbols-outlined">arrow_back</span> Back to
          backups
        </button>

        {/* Content */}
        {isRunning ? (
          <BackupRunningView
            backup={backup}
            progress={progressQuery.data ?? null}
            onCancel={handleCancel}
          />
        ) : (
          <BackupResultView backup={backup} onRetry={handleRetry} />
        )}
      </div>
    </DashboardLayout>
  );
}
