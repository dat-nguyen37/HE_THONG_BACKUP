import { Connection } from "../../../shared/types";
import { DB_TYPE_ICONS, STATUS_MAP_DETAIL } from "../constants";

interface Props {
  connection: Connection;
}

export default function ConnectionInfoCard({ connection }: Props) {
  const dbInfo = DB_TYPE_ICONS[connection.type] || DB_TYPE_ICONS.postgresql;
  const statusInfo =
    STATUS_MAP_DETAIL[connection.status] || STATUS_MAP_DETAIL.disconnected;

  return (
    <div
      className="bg-surface-container-low border border-outline-variant rounded-xl p-6 mb-6"
      style={{ borderLeft: `4px solid ${dbInfo.color}` }}
    >
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-primary mb-1">
            {connection.name}
          </h2>
          <p className="text-on-surface-variant capitalize">
            {connection.type} Database
          </p>
        </div>
        <div
          className={`${statusInfo.bgColor} ${statusInfo.textColor} px-3 py-1.5 rounded-full text-[11px] font-bold border border-current/20 flex items-center gap-1.5`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotColor} ${connection.status === "connected" ? "animate-pulse" : ""}`}
          />
          {statusInfo.label}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div>
          <span className="text-on-surface-variant text-xs font-medium">
            Type
          </span>
          <div className="flex items-center gap-2 mt-1">
            <span
              className="material-symbols-outlined text-[18px]"
              style={{ color: dbInfo.color }}
            >
              {dbInfo.icon}
            </span>
            <span className="text-on-surface text-sm capitalize">
              {connection.type}
            </span>
          </div>
        </div>
        <div>
          <span className="text-on-surface-variant text-xs font-medium">
            Host
          </span>
          <p className="text-on-surface text-sm mt-1 font-mono">
            {connection.host}
          </p>
        </div>
        <div>
          <span className="text-on-surface-variant text-xs font-medium">
            Port
          </span>
          <p className="text-on-surface text-sm mt-1 font-mono">
            {connection.port}
          </p>
        </div>
        <div>
          <span className="text-on-surface-variant text-xs font-medium">
            Last Ping
          </span>
          <p className="text-on-surface text-sm mt-1 font-mono">
            {connection.lastPingMs
              ? `${connection.lastPingMs}ms`
              : "N/A"}
          </p>
        </div>
      </div>
    </div>
  );
}
