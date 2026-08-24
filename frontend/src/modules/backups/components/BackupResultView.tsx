import { Backup } from "../../../shared/types";
import { formatFileSize, formatDuration, formatTimestamp } from "../../../shared/utils/format";

interface Props {
  backup: Backup;
  onRetry: () => void;
}

export default function BackupResultView({ backup, onRetry }: Props) {
  const isSuccess = backup.status === "completed";

  return (
    <>
      {/* Result Header */}
      <div className="text-center mb-8">
        <div
          className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${isSuccess ? "bg-green-500/10" : "bg-[#ef4444]/10"}`}
        >
          <span
            className={`material-symbols-outlined !text-4xl ${isSuccess ? "text-green-500" : "text-[#ef4444]"}`}
          >
            {isSuccess ? "check_circle" : "error"}
          </span>
        </div>
        <h1
          className={`font-headline-lg text-headline-lg mb-2 ${isSuccess ? "text-on-surface" : "text-[#ef4444]"}`}
        >
          {isSuccess ? "Backup Successful" : "Backup Failed"}
        </h1>
        <p className="text-on-surface-variant max-w-md mx-auto">
          {isSuccess
            ? "The database has been securely archived."
            : backup.errorMessage || "An error occurred during backup."}
        </p>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
          <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest mb-3">
            Session Identity
          </h3>
          <div className="space-y-2.5">
            <InfoRow label="Database" value={backup.connectionName} />
            <InfoRow label="Type" value={backup.connectionType} />
            <InfoRow label="Backup Type" value={backup.type} />
          </div>
        </div>
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
          <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest mb-3">
            Execution Metrics
          </h3>
          <div className="space-y-2.5">
            <InfoRow label="Started" value={formatTimestamp(backup.startedAt)} />
            <InfoRow
              label="Completed"
              value={formatTimestamp(backup.completedAt)}
            />
            <div className="flex justify-between">
              <span className="text-on-surface-variant text-sm">Duration</span>
              <span className="text-primary text-sm font-medium">
                {formatDuration(backup.durationMs)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* File Metadata */}
      {isSuccess && backup.filename && (
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="material-symbols-outlined text-primary text-[20px]">
              description
            </span>
            <h3 className="font-label-md text-label-md text-on-surface-variant">
              File Metadata
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
              <span className="block text-on-surface-variant text-xs">
                Filename
              </span>
              <span className="block text-on-surface text-sm font-mono mt-1">
                {backup.filename}
              </span>
            </div>
            <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
              <span className="block text-on-surface-variant text-xs">
                Size
              </span>
              <span className="block text-on-surface text-sm mt-1">
                {formatFileSize(backup.fileSize)}
              </span>
              {backup.compressedSize && (
                <span className="block text-primary text-xs mt-0.5">
                  → {formatFileSize(backup.compressedSize)} compressed
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      {!isSuccess && (
        <div className="flex justify-end gap-3">
          <button
            onClick={onRetry}
            className="bg-primary text-on-primary px-5 py-2.5 rounded-lg font-label-md flex items-center gap-2 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">
              refresh
            </span>{" "}
            Retry Backup
          </button>
        </div>
      )}
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-on-surface-variant text-sm">{label}</span>
      <span className="text-on-surface text-sm font-medium capitalize">
        {value}
      </span>
    </div>
  );
}
