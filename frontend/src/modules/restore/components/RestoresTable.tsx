import { useNavigate } from "react-router-dom";
import { Restore } from "../../../services/restoresApi";
import {
  getRestoreStatusInfo,
  formatDuration,
} from "../../../shared/utils/format";

interface Props {
  restores: Restore[];
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function RestoresTable({
  restores,
  page,
  totalPages,
  onPageChange,
}: Props) {
  const navigate = useNavigate();

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-outline-variant text-on-surface-variant text-[11px] font-medium uppercase tracking-wider">
            <th className="text-left px-6 py-3">Sao lưu</th>
            <th className="text-left px-6 py-3">Đích</th>
            <th className="text-left px-6 py-3">Trạng thái</th>
            <th className="text-left px-6 py-3">Thời gian</th>
            <th className="text-left px-6 py-3">Ngày tạo</th>
          </tr>
        </thead>
        <tbody>
          {restores.map((restore) => {
            const statusInfo = getRestoreStatusInfo(restore.status);
            return (
              <tr
                key={restore.id}
                onClick={() => navigate(`/restores/${restore.id}`)}
                className="border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high cursor-pointer transition-colors"
              >
                <td className="px-6 py-3.5 text-on-surface text-sm">
                  {restore.backupFilename}
                </td>
                <td className="px-6 py-3.5 text-on-surface-variant text-sm">
                  {restore.targetConnectionName} →{" "}
                  {restore.targetDatabaseName}
                </td>
                <td className="px-6 py-3.5">
                  <span
                    className={`text-[11px] px-2 py-1 rounded ${statusInfo.bgColor} ${statusInfo.color}`}
                  >
                    {statusInfo.label}
                  </span>
                </td>
                <td className="px-6 py-3.5 text-on-surface-variant text-sm">
                  {formatDuration(restore.durationMs)}
                </td>
                <td className="px-6 py-3.5 text-on-surface-variant text-sm">
                  {new Date(restore.createdAt).toLocaleString()}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-3 border-t border-outline-variant bg-surface-container-highest/50">
          <span className="text-on-surface-variant text-xs">
            Trang {page} / {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="px-3 py-1.5 rounded text-xs bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-on-surface disabled:opacity-50"
            >
              Trước
            </button>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded text-xs bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-on-surface disabled:opacity-50"
            >
              Sau
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
