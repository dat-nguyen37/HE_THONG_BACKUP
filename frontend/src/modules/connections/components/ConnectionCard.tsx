import { useNavigate } from "react-router-dom";
import { Connection } from "../../../shared/types";
import { DB_TYPE_ICONS, STATUS_MAP } from "../constants";

interface Props {
  connection: Connection;
  onEdit: (conn: Connection) => void;
}

export default function ConnectionCard({ connection, onEdit }: Props) {
  const navigate = useNavigate();
  const dbInfo = DB_TYPE_ICONS[connection.type] || DB_TYPE_ICONS.postgresql;
  const statusInfo =
    STATUS_MAP[connection.status] || STATUS_MAP.disconnected;

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 hover:bg-surface-container-high hover:border-primary/30 transition-all group">
      <div className="flex items-start justify-between mb-4">
        <div
          className="flex items-center gap-3 cursor-pointer flex-1"
          onClick={() => navigate(`/connections/${connection.id}`)}
        >
          <div
            className="w-11 h-11 flex items-center justify-center rounded-lg bg-surface-container-highest shrink-0"
            style={{ borderLeft: `4px solid ${dbInfo.borderColor}` }}
          >
            <span
              className="material-symbols-outlined"
              style={{ color: dbInfo.color }}
            >
              {dbInfo.icon}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors truncate">
              {connection.name}
            </h3>
            <p className="text-on-surface-variant text-sm truncate">
              {connection.databaseName}
            </p>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit(connection);
          }}
          className="material-symbols-outlined text-on-surface-variant hover:text-primary p-1 rounded transition-colors"
        >
          edit
        </button>
      </div>

      <div
        className="flex items-center justify-between text-sm cursor-pointer min-w-0"
        onClick={() => navigate(`/connections/${connection.id}`)}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-on-surface-variant text-xs capitalize px-2 py-0.5 rounded bg-surface-container-highest shrink-0">
            {connection.type}
          </span>
          <span className="text-on-surface-variant truncate">
            {connection.host}:{connection.port}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          <div
            className={`w-2 h-2 rounded-full ${statusInfo.dotColor} ${connection.status === "connected" ? "status-pulse" : ""}`}
          />
          <span className={`text-xs ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>
      </div>
    </div>
  );
}
