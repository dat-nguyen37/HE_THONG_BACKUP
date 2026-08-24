import { Backup, BackupProgress } from "../../../shared/types";
import { formatFileSize, formatDuration } from "../../../shared/utils/format";
import { BACKUP_STATUS_DETAIL, BACKUP_STAGES } from "../constants";

interface Props {
  backup: Backup;
  progress: BackupProgress | null;
  onCancel: () => void;
}

export default function BackupRunningView({ backup, progress, onCancel }: Props) {
  const statusInfo =
    BACKUP_STATUS_DETAIL[backup.status] || BACKUP_STATUS_DETAIL.pending;
  const currentStageIndex = BACKUP_STAGES.findIndex(
    (s) => s.key === (progress?.status || backup.status)
  );

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
      {/* DB Info */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-surface-container-highest flex items-center justify-center">
            <span className="material-symbols-outlined">database</span>
          </div>
          <div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              {backup.connectionName}
            </h2>
            <p className="text-on-surface-variant text-sm">
              {backup.connectionType} •{" "}
              {progress?.currentStage || "Starting..."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${statusInfo.dotColor} animate-pulse`}
          />
          <span className={`text-sm ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between items-end mb-2">
          <span className="font-headline-lg text-headline-lg text-on-surface">
            {progress?.progress || backup.progress}%
          </span>
          {progress?.dumpSize && progress?.totalSize && (
            <span className="text-on-surface-variant text-sm">
              ~{formatFileSize(progress.dumpSize)} /{" "}
              {formatFileSize(progress.totalSize)}
            </span>
          )}
        </div>
        <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${progress?.progress || backup.progress}%` }}
          />
        </div>
      </div>

      {/* Time Info */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
          <span className="block text-on-surface-variant text-xs">
            Current Stage
          </span>
          <span className="block font-headline-sm text-headline-sm text-on-surface truncate">
            {progress?.currentStage || "Starting..."}
          </span>
        </div>
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
          <span className="block text-on-surface-variant text-xs">
            Elapsed Time
          </span>
          <span className="block font-headline-sm text-headline-sm text-on-surface">
            {formatDuration(progress?.elapsedMs || 0)}
          </span>
        </div>
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
          <span className="block text-on-surface-variant text-xs">
            Estimated Remaining
          </span>
          <span className="block font-headline-sm text-headline-sm text-on-surface">
            {progress?.estimatedRemainingMs
              ? `~${formatDuration(progress.estimatedRemainingMs)}`
              : "Calculating..."}
          </span>
        </div>
      </div>

      {/* Sequence */}
      <div className="mb-6">
        <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest mb-3">
          Backup Sequence
        </h3>
        <div className="space-y-2">
          {BACKUP_STAGES.map((stage, index) => {
            const isCompleted = index < currentStageIndex;
            const isActive = index === currentStageIndex;
            return (
              <div
                key={stage.key}
                className="flex items-center justify-between p-3 bg-surface-container-lowest rounded-lg border border-outline-variant"
              >
                <div className="flex items-center gap-3">
                  {isCompleted ? (
                    <span className="material-symbols-outlined text-green-500">
                      check_circle
                    </span>
                  ) : isActive ? (
                    <svg
                      className="spinner"
                      viewBox="0 0 50 50"
                      style={{ width: 20, height: 20 }}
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
                    <span className="material-symbols-outlined text-on-surface-variant">
                      radio_button_unchecked
                    </span>
                  )}
                  <span
                    className={`text-sm ${isCompleted || isActive ? "text-on-surface" : "text-on-surface-variant"}`}
                  >
                    {stage.label}
                  </span>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded ${isCompleted ? "bg-green-500/10 text-green-500" : isActive ? "bg-primary/10 text-primary" : "bg-surface-container-highest text-on-surface-variant"}`}
                >
                  {isCompleted
                    ? "Completed"
                    : isActive
                      ? "In Progress"
                      : "Pending"}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-on-surface-variant text-xs flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[14px]">info</span>
          Your data is encrypted using AES-256 before transit.
        </span>
        <button
          onClick={onCancel}
          className="bg-[#ef4444] text-white px-4 py-2 rounded-lg font-label-md flex items-center gap-2 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">cancel</span>{" "}
          Cancel Backup
        </button>
      </div>
    </div>
  );
}
