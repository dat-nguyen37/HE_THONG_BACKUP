import { RestoreLog } from "../../../services/restoresApi";
import { getLogColor } from "../../../shared/utils/format";

interface Props {
  logs: RestoreLog[];
}

export default function RestoreLogs({ logs }: Props) {
  return (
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
  );
}
