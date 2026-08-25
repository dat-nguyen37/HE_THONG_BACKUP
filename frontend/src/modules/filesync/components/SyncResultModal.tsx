import { SyncResult } from "../../../services/filesyncApi";

interface Props {
  result: SyncResult;
  onClose: () => void;
}

export default function SyncResultModal({ result, onClose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-on-surface text-lg font-semibold">
              Sync Result
            </h3>
            <button
              onClick={onClose}
              className="text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div
            className={`p-4 rounded-lg mb-4 ${
              result.status === "completed"
                ? "bg-green-500/10 border border-green-500/20"
                : result.status === "failed"
                  ? "bg-red-500/10 border border-red-500/20"
                  : "bg-yellow-500/10 border border-yellow-500/20"
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`material-symbols-outlined ${
                  result.status === "completed"
                    ? "text-green-500"
                    : result.status === "failed"
                      ? "text-red-500"
                      : "text-yellow-500"
                }`}
              >
                {result.status === "completed"
                  ? "check_circle"
                  : result.status === "failed"
                    ? "error"
                    : "warning"}
              </span>
              <span className="text-on-surface font-medium">
                {result.status === "completed" ? "Thành công" : result.status === "failed" ? "Thất bại" : "Một phần"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <p className="text-on-surface-variant text-xs">Total</p>
              <p className="text-on-surface font-semibold">
                {result.totalFiles}
              </p>
            </div>
            <div className="text-center">
              <p className="text-on-surface-variant text-xs">Success</p>
              <p className="text-green-500 font-semibold">
                {result.successFiles}
              </p>
            </div>
            <div className="text-center">
              <p className="text-on-surface-variant text-xs">Failed</p>
              <p className="text-red-500 font-semibold">
                {result.failedFiles}
              </p>
            </div>
          </div>

          {result.errors.length > 0 && (
            <div className="mb-4">
              <p className="text-on-surface-variant text-xs mb-2">Errors:</p>
              <div className="bg-surface-container-high rounded-lg p-3 max-h-32 overflow-y-auto">
                {result.errors.map((err, i) => (
                  <p key={i} className="text-red-500 text-xs">
                    {err}
                  </p>
                ))}
              </div>
            </div>
          )}

          {result.logs.length > 0 && (
            <div>
              <p className="text-on-surface-variant text-xs mb-2">Logs:</p>
              <pre className="bg-surface-container-high rounded-lg p-3 max-h-40 overflow-y-auto text-xs font-mono text-on-surface">
                {result.logs.join("\n")}
              </pre>
            </div>
          )}

          <div className="mt-4 text-xs text-on-surface-variant">
            Duration: {(result.duration / 1000).toFixed(1)}s
          </div>
        </div>
      </div>
    </div>
  );
}
