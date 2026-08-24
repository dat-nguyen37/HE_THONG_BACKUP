import { SshServer } from "../../../services/sshApi";
import { SERVER_STATUS_MAP } from "../constants";

interface Props {
  server: SshServer;
  isConnecting: boolean;
  onConnect: () => void;
}

export default function ServerInfoCard({
  server,
  isConnecting,
  onConnect,
}: Props) {
  const statusInfo =
    SERVER_STATUS_MAP[server.status] || SERVER_STATUS_MAP.disconnected;

  return (
    <div className="bg-surface-container border border-outline-variant rounded-xl p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-2xl">
              dns
            </span>
          </div>
          <div>
            <h2 className="text-on-surface font-semibold text-lg">
              {server.name}
            </h2>
            <p className="text-on-surface-variant text-sm">
              {server.username}@{server.host}:{server.port}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className={`w-3 h-3 rounded-full ${statusInfo.dotColor}`}
            />
            <span className="text-sm text-on-surface-variant capitalize">
              {server.status}
            </span>
          </div>
          {server.status !== "connected" && (
            <button
              onClick={onConnect}
              disabled={isConnecting}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {isConnecting ? "Connecting..." : "Connect"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
