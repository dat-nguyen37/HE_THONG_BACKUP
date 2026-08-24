import { useNavigate } from "react-router-dom";
import { ConnectionTree, FileItem } from "../../../services/filesApi";
import { formatFileSize, formatRelativeTime, getDbIcon } from "../../../shared/utils/format";
import { DB_TYPE_COLORS } from "../constants";

interface Props {
  directories: ConnectionTree[];
  expandedConnection: string | null;
  connectionFiles: FileItem[];
  filePage: number;
  fileTotalPages: number;
  fileTotal: number;
  loadingFiles: boolean;
  deletingId: string | null;
  onToggleConnection: (id: string) => void;
  onDeleteFile: (id: string) => void;
  onDeleteAllFiles: (id: string, name: string) => void;
  onFilePageChange: (page: number) => void;
}

export default function ConnectionFileList({
  directories,
  expandedConnection,
  connectionFiles,
  filePage,
  fileTotalPages,
  fileTotal,
  loadingFiles,
  deletingId,
  onToggleConnection,
  onDeleteFile,
  onDeleteAllFiles,
  onFilePageChange,
}: Props) {
  const navigate = useNavigate();

  if (directories.length === 0) {
    return (
      <div className="text-center py-20 bg-surface-container-low border border-outline-variant rounded-xl">
        <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">
          folder_off
        </span>
        <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">
          Chưa có file nào
        </h2>
        <p className="text-on-surface-variant">
          Tạo bản sao lưu để xem file tại đây.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {directories.map((dir) => {
        const isExpanded = expandedConnection === dir.connectionId;
        const dbColor = DB_TYPE_COLORS[dir.connectionType] || "#666";

        return (
          <div
            key={dir.connectionId}
            className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden"
          >
            {/* Connection Header */}
            <div
              onClick={() => onToggleConnection(dir.connectionId)}
              className="flex items-center justify-between p-4 cursor-pointer hover:bg-surface-container-high transition-colors"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`material-symbols-outlined text-on-surface-variant transition-transform ${isExpanded ? "rotate-90" : ""}`}
                >
                  chevron_right
                </span>
                <div
                  className="w-10 h-10 flex items-center justify-center rounded-lg bg-surface-container-highest"
                  style={{ borderLeft: `4px solid ${dbColor}` }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ color: dbColor }}
                  >
                    {getDbIcon(dir.connectionType)}
                  </span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">
                    {dir.connectionName}
                  </h3>
                  <p className="text-on-surface-variant text-xs">
                    {dir.databaseName} • {dir.fileCount} files • Giữ:{" "}
                    {dir.retentionDays} ngày
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-on-surface font-medium text-sm">
                  {formatFileSize(dir.totalSize)}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteAllFiles(dir.connectionId, dir.connectionName);
                  }}
                  className="material-symbols-outlined text-on-surface-variant hover:text-error text-[18px] p-1 rounded transition-colors"
                  title="Delete all files"
                >
                  delete_sweep
                </button>
              </div>
            </div>

            {/* Files (loaded on demand) */}
            {isExpanded && (
              <div className="border-t border-outline-variant">
                {loadingFiles ? (
                  <div className="flex items-center justify-center py-8">
                    <svg className="spinner" viewBox="0 0 50 50">
                      <circle
                        className="path"
                        cx="25"
                        cy="25"
                        fill="none"
                        r="20"
                        strokeWidth="5"
                      />
                    </svg>
                  </div>
                ) : connectionFiles.length === 0 ? (
                  <div className="py-8 text-center text-on-surface-variant text-sm">
                    Không có file trong kết nối này
                  </div>
                ) : (
                  <>
                    {connectionFiles.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center justify-between px-6 py-3 hover:bg-surface-container-high transition-colors border-b border-outline-variant last:border-b-0"
                      >
                        <div
                          className="flex items-center gap-3 cursor-pointer flex-1"
                          onClick={() => navigate(`/files/${file.id}`)}
                        >
                          <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                            description
                          </span>
                          <div>
                            <p className="text-on-surface text-sm">
                              {file.filename}
                            </p>
                            <p className="text-on-surface-variant text-xs">
                              {formatRelativeTime(file.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-on-surface-variant text-sm">
                            {formatFileSize(file.fileSize)}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteFile(file.id);
                            }}
                            disabled={deletingId === file.id}
                            className="material-symbols-outlined text-on-surface-variant hover:text-error text-[18px] p-1 rounded transition-colors disabled:opacity-50"
                          >
                            {deletingId === file.id
                              ? "hourglass_empty"
                              : "delete"}
                          </button>
                        </div>
                      </div>
                    ))}

                    {/* File Pagination */}
                    {fileTotalPages > 1 && (
                      <div className="flex items-center justify-between px-6 py-3 bg-surface-container-highest/50">
                        <span className="text-on-surface-variant text-xs">
                          Trang {filePage} / {fileTotalPages} ({fileTotal}{" "}
                          files)
                        </span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => onFilePageChange(filePage - 1)}
                            disabled={filePage === 1}
                            className="px-3 py-1 rounded text-xs bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                          >
                            Trước
                          </button>
                          <button
                            onClick={() => onFilePageChange(filePage + 1)}
                            disabled={filePage === fileTotalPages}
                            className="px-3 py-1 rounded text-xs bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                          >
                            Sau
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
