import { DockerContainer } from "../../../services/sshApi";
import { CONTAINER_STATE_MAP } from "../constants";

interface Props {
  container: DockerContainer;
  actionLoading: string | null;
  onAction: (action: "start" | "stop" | "restart", id: string) => void;
  onViewLogs: (container: DockerContainer) => void;
}

export default function ContainerCard({
  container,
  actionLoading,
  onAction,
  onViewLogs,
}: Props) {
  const stateInfo =
    CONTAINER_STATE_MAP[container.state] || CONTAINER_STATE_MAP.created;
  const isActionLoading =
    actionLoading && actionLoading.endsWith(`-${container.id}`);

  return (
    <div className="bg-surface-container border border-outline-variant rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className={`w-3 h-3 rounded-full ${stateInfo.dotColor}`} />
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-on-surface font-medium">{container.name}</h4>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  container.state === "running"
                    ? "bg-green-500/10 text-green-500"
                    : container.state === "exited"
                      ? "bg-red-500/10 text-red-500"
                      : "bg-gray-500/10 text-gray-500"
                }`}
              >
                {stateInfo.label}
              </span>
            </div>
            <p className="text-on-surface-variant text-xs mt-0.5">
              {container.image}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {container.ports && (
            <span className="text-xs text-on-surface-variant bg-surface-container-highest px-2 py-1 rounded hidden md:inline">
              {container.ports}
            </span>
          )}

          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            {container.state === "running" ? (
              <>
                <button
                  onClick={() => onAction("stop", container.id)}
                  disabled={actionLoading !== null}
                  className={`p-1.5 rounded transition-all ${
                    actionLoading !== null
                      ? "opacity-20 cursor-not-allowed pointer-events-none"
                      : "text-yellow-500 hover:bg-yellow-500/10"
                  }`}
                  title="Stop"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    stop
                  </span>
                </button>
                <button
                  onClick={() => onAction("restart", container.id)}
                  disabled={actionLoading !== null}
                  className={`p-1.5 rounded transition-all ${
                    actionLoading !== null
                      ? "opacity-20 cursor-not-allowed pointer-events-none"
                      : "text-blue-500 hover:bg-blue-500/10"
                  }`}
                  title="Restart"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    restart_alt
                  </span>
                </button>
              </>
            ) : (
              <button
                onClick={() => onAction("start", container.id)}
                disabled={actionLoading !== null}
                className={`p-1.5 rounded transition-all ${
                  actionLoading !== null
                    ? "opacity-20 cursor-not-allowed pointer-events-none"
                    : "text-green-500 hover:bg-green-500/10"
                }`}
                title="Start"
              >
                <span className="material-symbols-outlined text-[18px]">
                  play_arrow
                </span>
              </button>
            )}
            <button
              onClick={() => onViewLogs(container)}
              disabled={actionLoading !== null}
              className={`p-1.5 rounded transition-all ${
                actionLoading !== null
                  ? "opacity-20 cursor-not-allowed pointer-events-none"
                  : "text-on-surface-variant hover:bg-on-surface/10"
              }`}
              title="View Logs"
            >
              <span className="material-symbols-outlined text-[18px]">
                terminal
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-2">
        <p className="text-xs text-on-surface-variant/60">{container.status}</p>
        {isActionLoading && (
          <span className="text-xs text-primary flex items-center gap-1">
            <svg
              className="animate-spin h-3 w-3"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            {actionLoading?.startsWith("start") && "Starting..."}
            {actionLoading?.startsWith("stop") && "Stopping..."}
            {actionLoading?.startsWith("restart") && "Restarting..."}
          </span>
        )}
      </div>
    </div>
  );
}
