import { Link, useNavigate } from "react-router-dom";
import { SshServer } from "../../../services/sshApi";
import { SERVER_STATUS_MAP } from "../constants";

interface Props {
  server: SshServer;
  onDelete: (id: string) => void;
}

export default function ServerCard({ server, onDelete }: Props) {
  const navigate = useNavigate();
  const statusInfo =
    SERVER_STATUS_MAP[server.status] || SERVER_STATUS_MAP.disconnected;

  return (
    <div
      className="bg-surface-container border border-outline-variant rounded-xl p-5 hover:border-primary/50 transition-colors cursor-pointer"
      onClick={() => navigate(`/servers/${server.id}`)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-primary">dns</span>
          </div>
          <div>
            <h3 className="text-on-surface font-medium">{server.name}</h3>
            <p className="text-on-surface-variant text-xs">
              {server.host}:{server.port}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${statusInfo.dotColor}`}
          />
          <span className={`text-xs ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-on-surface-variant mb-3">
        <span className="material-symbols-outlined text-[14px]">person</span>
        {server.username}
        <span className="ml-2 px-1.5 py-0.5 bg-surface-container-highest rounded text-[10px]">
          {server.auth_type === "password" ? "Mật khẩu" : "Khóa"}
        </span>
      </div>

      {server.last_connected_at && (
        <p className="text-xs text-on-surface-variant/60">
          Kết nối lần cuối:{" "}
          {new Date(server.last_connected_at).toLocaleString()}
        </p>
      )}

      <div
        className="flex gap-2 mt-3 pt-3 border-t border-outline-variant"
        onClick={(e) => e.stopPropagation()}
      >
        <Link
          to={`/servers/${server.id}`}
          className="flex-1 text-center py-1.5 text-xs text-primary hover:bg-primary/10 rounded transition-colors"
        >
          Quản lý
        </Link>
        <button
          onClick={() => onDelete(server.id)}
          className="px-3 py-1.5 text-xs text-error hover:bg-error/10 rounded transition-colors"
        >
          Xóa
        </button>
      </div>
    </div>
  );
}
