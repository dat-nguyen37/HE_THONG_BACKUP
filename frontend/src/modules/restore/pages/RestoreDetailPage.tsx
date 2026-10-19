import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  useRestore,
  useRestoreProgress,
  useRestoreLogs,
  useCancelRestore,
} from "../hooks/useRestores";
import { RUNNING_STATUSES } from "../constants";
import { getRestoreStatusInfo } from "../../../shared/utils/format";
import RestoreProgressView from "../components/RestoreProgressView";
import RestoreResultBanner from "../components/RestoreResultBanner";
import RestoreLogs from "../components/RestoreLogs";
import DetailSkeleton from "../components/DetailSkeleton";

export default function RestoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const restoreQuery = useRestore(id!);
  const isRunning =
    restoreQuery.data && RUNNING_STATUSES.includes(restoreQuery.data.status);

  const progressQuery = useRestoreProgress(id!, isRunning ?? false);
  const logsQuery = useRestoreLogs(id!);
  const cancelMutation = useCancelRestore();

  const restore = restoreQuery.data;

  function handleCancel() {
    if (!id) return;
    cancelMutation.mutate(id, {
      onSuccess: () => restoreQuery.refetch(),
    });
  }

  if (restoreQuery.isPending) {
    return (
      <DashboardLayout>
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (restoreQuery.error || !restore) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="text-on-surface-variant mb-4">
            {restoreQuery.error?.message || "Restore not found"}
          </p>
          <button
            onClick={() => navigate("/restores")}
            className="text-primary hover:underline"
          >
            Back to restores
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const statusInfo = getRestoreStatusInfo(restore.status);

  return (
    <DashboardLayout title={`Restore - ${restore.targetDatabaseName}`}>
      <div className="">
        <button
          onClick={() => navigate("/restores")}
          className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface mb-6 transition-colors"
        >
          <span className="material-symbols-outlined">arrow_back</span> Back to
          restores
        </button>

        {/* Status Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h2 className="font-headline-lg text-headline-lg text-on-surface">
                {restore.targetDatabaseName}
              </h2>
              <span
                className={`text-[11px] px-2 py-1 rounded ${statusInfo.bgColor} ${statusInfo.color} font-bold`}
              >
                {statusInfo.label}
              </span>
            </div>
            <p className="text-on-surface-variant text-sm">
              Restore from {restore.backupFilename} →{" "}
              {restore.targetConnectionName}
            </p>
          </div>
        </div>

        {/* Progress or Result */}
        {isRunning ? (
          <RestoreProgressView
            restore={restore}
            progress={progressQuery.data ?? null}
            onCancel={handleCancel}
          />
        ) : (
          <RestoreResultBanner restore={restore} />
        )}

        {/* Logs */}
        <RestoreLogs logs={logsQuery.data ?? []} />
      </div>
    </DashboardLayout>
  );
}
