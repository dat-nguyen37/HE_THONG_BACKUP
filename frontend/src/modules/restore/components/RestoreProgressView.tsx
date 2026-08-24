import { Restore, RestoreProgress } from "../../../services/restoresApi";
import { formatDuration } from "../../../shared/utils/format";
import { RESTORE_STAGES } from "../constants";

interface Props {
  restore: Restore;
  progress: RestoreProgress | null;
  onCancel: () => void;
}

export default function RestoreProgressView({
  restore,
  progress,
  onCancel,
}: Props) {
  const currentStageIndex = RESTORE_STAGES.indexOf(restore.currentStage || "");

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 mb-6">
      <div className="flex justify-between items-end mb-2">
        <span className="font-headline-lg text-headline-lg text-on-surface">
          {progress?.progress || restore.progress}%
        </span>
        <span className="text-on-surface-variant text-sm">
          {restore.currentStage?.replace(/_/g, " ") || "Starting..."}
        </span>
      </div>
      <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden mb-4">
        <div
          className="h-full bg-primary rounded-full transition-all duration-500"
          style={{ width: `${progress?.progress || restore.progress}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
          <span className="block text-on-surface-variant text-xs">Stage</span>
          <span className="block font-headline-sm text-headline-sm text-on-surface truncate">
            {restore.currentStage?.replace(/_/g, " ") || "Starting..."}
          </span>
        </div>
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
          <span className="block text-on-surface-variant text-xs">
            Elapsed
          </span>
          <span className="block font-headline-sm text-headline-sm text-on-surface">
            {formatDuration(progress?.elapsedMs || 0)}
          </span>
        </div>
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
          <span className="block text-on-surface-variant text-xs">
            Remaining
          </span>
          <span className="block font-headline-sm text-headline-sm text-on-surface">
            {progress?.estimatedRemainingMs
              ? `~${formatDuration(progress.estimatedRemainingMs)}`
              : "..."}
          </span>
        </div>
      </div>

      {/* Stage Sequence */}
      <div className="space-y-2">
        {RESTORE_STAGES.map((stage, index) => {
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

      <div className="flex justify-end mt-4">
        <button
          onClick={onCancel}
          className="bg-[#ef4444] text-white px-4 py-2 rounded-lg font-label-md flex items-center gap-2 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">cancel</span>{" "}
          Cancel
        </button>
      </div>
    </div>
  );
}
