import { useNavigate } from "react-router-dom";
import { Backup } from "../../../shared/types";
import { formatFileSize, formatTimestamp } from "../../../shared/utils/format";
import { BACKUP_STATUS_MAP } from "../constants";

interface Props {
  backups: Backup[];
  page: number;
  limit: number;
  hasMore: boolean;
  onPageChange: (page: number) => void;
}

export default function BackupsTable({
  backups,
  page,
  limit,
  hasMore,
  onPageChange,
}: Props) {
  const navigate = useNavigate();
  const rangeStart = (page - 1) * limit + 1;
  const rangeEnd = rangeStart + backups.length - 1;

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden w-full">
      <div className="flex flex-col gap-3 px-6 py-4 border-b border-outline-variant md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-headline-sm text-headline-sm text-on-surface">
            Sao lưu gần đây
          </h2>
          <p className="text-sm text-on-surface-variant">
            Các lần sao lưu mới nhất từ workspace này
          </p>
        </div>
        <span className="text-sm text-on-surface-variant">
          {backups.length} bản ghi
        </span>
      </div>

      {backups.length === 0 ? (
        <div className="text-center py-12 text-on-surface-variant">
          Chưa có bản sao lưu nào
        </div>
      ) : (
        <>
          <table className="w-full">
            <thead>
              <tr className="border-b border-outline-variant text-on-surface-variant text-[11px] font-medium uppercase tracking-wider">
                <th className="text-left px-6 py-3">Thời gian</th>
                <th className="text-left px-6 py-3">Đích</th>
                <th className="text-left px-6 py-3">Trạng thái</th>
                <th className="text-right px-6 py-3">Kích thước</th>
              </tr>
            </thead>
            <tbody>
              {backups.map((backup) => {
                const status =
                  BACKUP_STATUS_MAP[backup.status] || BACKUP_STATUS_MAP.pending;
                return (
                  <tr
                    key={backup.id}
                    onClick={() => navigate(`/backups/${backup.id}`)}
                    className="border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 text-on-surface text-sm">
                      {formatTimestamp(backup.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-on-surface text-sm max-w-[150px] truncate">
                      {backup.connectionName}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full ${status.dotColor} ${["pending", "dumping", "compressing", "uploading"].includes(backup.status) ? "animate-pulse" : ""}`}
                        />
                        <span className={`text-sm ${status.color}`}>
                          {status.label}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-on-surface text-sm text-right">
                      {backup.fileSize
                        ? formatFileSize(backup.fileSize)
                        : "N/A"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="flex flex-col gap-3 px-6 py-4 border-t border-outline-variant bg-surface-container-highest md:flex-row md:items-center md:justify-between">
            <div className="text-sm text-on-surface-variant">
              Showing {rangeStart}-{rangeEnd}
            </div>
            <div className="flex items-center gap-3">
              <button
                disabled={page === 1}
                onClick={() => onPageChange(page - 1)}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={!hasMore}
                onClick={() => onPageChange(page + 1)}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
