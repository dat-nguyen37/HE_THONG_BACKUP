import { useNavigate } from "react-router-dom";
import { Alert } from "../../../services/alertsApi";

interface Props {
  alert: Alert;
  onMarkAsRead: (id: string) => void;
  onDismiss: (id: string) => void;
}

function getSeverityIcon(severity: string) {
  switch (severity) {
    case "error":
      return "error";
    case "warning":
      return "warning";
    case "info":
      return "info";
    default:
      return "notifications";
  }
}

function getSeverityColor(severity: string) {
  switch (severity) {
    case "error":
      return "text-red-400 bg-red-400/10";
    case "warning":
      return "text-yellow-400 bg-yellow-400/10";
    case "info":
      return "text-blue-400 bg-blue-400/10";
    default:
      return "text-gray-400 bg-gray-400/10";
  }
}

export default function AlertCard({ alert, onMarkAsRead, onDismiss }: Props) {
  const navigate = useNavigate();

  function navigateToRelated() {
    if (alert.backupId) {
      navigate(`/backups/${alert.backupId}`);
    } else if (alert.restoreId) {
      navigate(`/restores/${alert.restoreId}`);
    } else if (alert.connectionId) {
      navigate(`/connections/${alert.connectionId}`);
    }
  }

  return (
    <div
      className={`bg-surface-container-low border border-outline-variant rounded-xl p-4 transition-all ${
        !alert.isRead ? "border-l-4 border-l-primary" : ""
      }`}
    >
      <div className="flex items-start gap-4">
        {/* Severity Icon */}
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${getSeverityColor(alert.severity)}`}
        >
          <span className="material-symbols-outlined text-[20px]">
            {getSeverityIcon(alert.severity)}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-label-lg text-label-lg text-on-surface">
              {alert.title}
            </h3>
            {!alert.isRead && (
              <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
            )}
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full ${getSeverityColor(alert.severity)}`}
            >
              {alert.severity}
            </span>
          </div>
          <p className="text-on-surface-variant text-sm mb-2">
            {alert.message}
          </p>
          <div className="flex items-center gap-4 text-xs text-on-surface-variant/60">
            <span>{new Date(alert.createdAt).toLocaleString()}</span>
            <span>Type: {alert.type.replace("_", " ")}</span>
            {(alert.backupId || alert.restoreId || alert.connectionId) && (
              <button
                onClick={navigateToRelated}
                className="text-primary hover:underline"
              >
                View details →
              </button>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {!alert.isRead && (
            <button
              onClick={() => onMarkAsRead(alert.id)}
              className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded-lg hover:bg-surface-container-high"
              title="Mark as read"
            >
              <span className="material-symbols-outlined text-[18px]">
                mark_email_read
              </span>
            </button>
          )}
          <button
            onClick={() => onDismiss(alert.id)}
            className="p-2 text-on-surface-variant hover:text-error transition-colors rounded-lg hover:bg-surface-container-high"
            title="Dismiss"
          >
            <span className="material-symbols-outlined text-[18px]">
              delete
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
