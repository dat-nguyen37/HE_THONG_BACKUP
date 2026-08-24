import { FileDetail } from "../../../services/filesApi";

interface Props {
  file: FileDetail;
}

export default function LifecycleEvents({ file }: Props) {
  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">
          Lifecycle Events
        </h3>
      </div>
      <div className="space-y-4">
        {file.completedAt && (
          <div className="flex items-start gap-3">
            <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
            <div className="flex-1">
              <p className="text-on-surface text-sm font-medium">
                Backup Completed
              </p>
              <p className="text-on-surface-variant text-xs mt-0.5">
                {file.durationMs
                  ? `Duration: ${Math.round(file.durationMs / 1000)}s`
                  : "Completed successfully"}
              </p>
            </div>
            <span className="text-on-surface-variant text-xs">
              {new Date(file.completedAt).toLocaleString()}
            </span>
          </div>
        )}
        <div className="flex items-start gap-3">
          <div className="w-3 h-3 rounded-full bg-primary mt-1.5" />
          <div className="flex-1">
            <p className="text-on-surface text-sm font-medium">
              Uploaded to MinIO
            </p>
            <p className="text-on-surface-variant text-xs mt-0.5">
              File stored successfully
            </p>
          </div>
          <span className="text-on-surface-variant text-xs">
            {new Date(file.createdAt).toLocaleString()}
          </span>
        </div>
        <div className="flex items-start gap-3">
          <div className="w-3 h-3 rounded-full bg-on-surface-variant mt-1.5" />
          <div className="flex-1">
            <p className="text-on-surface text-sm font-medium">
              Backup Initiated
            </p>
            <p className="text-on-surface-variant text-xs mt-0.5">
              Triggered by{" "}
              {file.type === "scheduled" ? "Scheduler" : "Manual"}
            </p>
          </div>
          <span className="text-on-surface-variant text-xs">
            {new Date(file.createdAt).toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}
