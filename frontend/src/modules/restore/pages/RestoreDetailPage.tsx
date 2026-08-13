import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { restoresApi } from "../../../services/restoresApi";
import { ApiError } from "../../../services/api";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { Restore, RestoreProgress, RestoreLog } from "../../../shared/types";
import { getRestoreStatusInfo as getStatusInfo, formatDuration as formatDurationMs, getLogColor } from "../../../shared/utils/format";

const STAGES = ["downloading", "creating_safety_snapshot", "restoring"];

export default function RestoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [restore, setRestore] = useState<Restore | null>(null);
  const [progress, setProgress] = useState<RestoreProgress | null>(null);
  const [logs, setLogs] = useState<RestoreLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRestore = useCallback(async () => {
    if (!id) return;
    try {
      const res = await restoresApi.getById(id);
      setRestore(res);
      const logsRes = await restoresApi.getLogs(id);
      setLogs(logsRes);
      if (
        [
          "pending",
          "downloading",
          "creating_safety_snapshot",
          "restoring",
        ].includes(res.status)
      ) {
        const progRes = await restoresApi.getProgress(id);
        setProgress(progRes);
      }
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRestore();
  }, [loadRestore]);

  useEffect(() => {
    if (
      !id ||
      !restore ||
      ![
        "pending",
        "downloading",
        "creating_safety_snapshot",
        "restoring",
      ].includes(restore.status)
    )
      return;
    const interval = setInterval(async () => {
      try {
        const progRes = await restoresApi.getProgress(id);
        setProgress(progRes);
        const res = await restoresApi.getById(id);
        setRestore(res);
        const logsRes = await restoresApi.getLogs(id);
        setLogs(logsRes);
        if (["completed", "failed", "cancelled"].includes(res.status))
          clearInterval(interval);
      } catch {}
    }, 2000);
    return () => clearInterval(interval);
  }, [id, restore?.status]);

  async function handleCancel() {
    if (!id) return;
    try {
      await restoresApi.cancel(id);
      await loadRestore();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50">
            <circle
              className="path"
              cx="25"
              cy="25"
              fill="none"
              r="20"
              stroke-width="5"
            />
          </svg>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !restore) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="text-on-surface-variant mb-4">
            {error || "Restore not found"}
          </p>
          <button
            onClick={() => navigate("/restore")}
            className="text-primary hover:underline"
          >
            Back to restores
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const statusInfo = getStatusInfo(restore.status);
  const isRunning = [
    "pending",
    "downloading",
    "creating_safety_snapshot",
    "restoring",
  ].includes(restore.status);
  const currentStageIndex = STAGES.indexOf(restore.currentStage || "");

  return (
    <DashboardLayout title={`Restore - ${restore.targetDatabaseName}`}>
      <div className="">
        <button
          onClick={() => navigate("/restore")}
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
          {isRunning && (
            <button
              onClick={handleCancel}
              className="bg-[#ef4444] text-white px-4 py-2 rounded-lg font-label-md flex items-center gap-2 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">
                cancel
              </span>{" "}
              Cancel
            </button>
          )}
        </div>

        {/* Progress Bar */}
        {isRunning && (
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 mb-6">
            <div className="flex justify-between items-end mb-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">
                {progress?.progress || restore.progress}%
              </span>
              <span className="text-on-surface-variant text-sm">
                {restore.currentStage || "Starting..."}
              </span>
            </div>
            <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${progress?.progress || restore.progress}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                <span className="block text-on-surface-variant text-xs">
                  Stage
                </span>
                <span className="block font-headline-sm text-headline-sm text-on-surface truncate">
                  {restore.currentStage || "Starting..."}
                </span>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                <span className="block text-on-surface-variant text-xs">
                  Elapsed
                </span>
                <span className="block font-headline-sm text-headline-sm text-on-surface">
                  {formatDurationMs(progress?.elapsedMs || 0)}
                </span>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                <span className="block text-on-surface-variant text-xs">
                  Remaining
                </span>
                <span className="block font-headline-sm text-headline-sm text-on-surface">
                  {progress?.estimatedRemainingMs
                    ? `~${formatDurationMs(progress.estimatedRemainingMs)}`
                    : "..."}
                </span>
              </div>
            </div>

            {/* Stage Sequence */}
            <div className="mt-4 space-y-2">
              {STAGES.map((stage, index) => {
                const isCompleted = index < currentStageIndex;
                const isActive = index === currentStageIndex;
                return (
                  <div
                    key={stage}
                    className="flex items-center justify-between p-2.5 bg-surface-container-lowest rounded-lg border border-outline-variant"
                  >
                    <div className="flex items-center gap-2">
                      {isCompleted ? (
                        <span className="material-symbols-outlined text-green-500 text-[18px]">
                          check_circle
                        </span>
                      ) : isActive ? (
                        <svg
                          className="spinner"
                          viewBox="0 0 50 50"
                          style={{ width: 18, height: 18 }}
                        >
                          <circle
                            className="path"
                            cx="25"
                            cy="25"
                            fill="none"
                            r="20"
                            stroke-width="5"
                          />
                        </svg>
                      ) : (
                        <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                          radio_button_unchecked
                        </span>
                      )}
                      <span className="text-sm capitalize">
                        {stage.replace(/_/g, " ")}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded ${isCompleted ? "bg-green-500/10 text-green-500" : isActive ? "bg-primary/10 text-primary" : "bg-surface-container-highest text-on-surface-variant"}`}
                    >
                      {isCompleted ? "Done" : isActive ? "Active" : "Pending"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Result */}
        {!isRunning && (
          <div
            className={`p-5 rounded-xl border mb-6 ${restore.status === "completed" ? "bg-green-500/5 border-green-500/20" : "bg-[#ef4444]/5 border-[#ef4444]/20"}`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`material-symbols-outlined text-3xl ${restore.status === "completed" ? "text-green-500" : "text-[#ef4444]"}`}
              >
                {restore.status === "completed" ? "check_circle" : "error"}
              </span>
              <div>
                <p
                  className={`font-headline-sm text-headline-sm ${restore.status === "completed" ? "text-green-500" : "text-[#ef4444]"}`}
                >
                  {restore.status === "completed"
                    ? "Restore Completed"
                    : restore.status === "cancelled"
                      ? "Restore Cancelled"
                      : "Restore Failed"}
                </p>
                {restore.errorMessage && (
                  <p className="text-on-surface-variant text-sm mt-1">
                    {restore.errorMessage}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Logs */}
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
          <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4">
            Restore Logs
          </h3>
          {logs.length === 0 ? (
            <p className="text-on-surface-variant text-sm text-center py-4">
              No logs yet
            </p>
          ) : (
            <div className="bg-surface-container-lowest rounded-lg p-4 max-h-80 overflow-y-auto font-mono text-xs space-y-1">
              {logs.map((log) => (
                <div key={log.id} className="flex gap-3">
                  <span className="text-on-surface-variant w-16 shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                  <span
                    className={`w-16 shrink-0 uppercase font-bold ${getLogColor(log.level)}`}
                  >
                    {log.level}
                  </span>
                  <span className="text-on-surface-variant w-32 shrink-0">
                    [{log.stage}]
                  </span>
                  <span className="text-on-surface">{log.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
