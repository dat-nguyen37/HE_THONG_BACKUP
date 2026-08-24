import { Link } from "react-router-dom";
import { Connection } from "../../../shared/types";

interface Props {
  connections: Connection[];
  selectedConnection: Connection | null;
  onSelectConnection: (conn: Connection) => void;
  onStartBackup: () => void;
  isStarting: boolean;
  schedulesCount: number;
}

export default function BackupQuickTab({
  connections,
  selectedConnection,
  onSelectConnection,
  onStartBackup,
  isStarting,
  schedulesCount,
}: Props) {
  return (
    <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      {/* Quick Backup */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 min-h-[320px] max-w-full">
        <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">
          Tạo sao lưu ngay
        </h2>
        {connections.length === 0 ? (
          <div className="rounded-lg border border-dashed border-outline-variant p-8 text-center">
            <p className="text-on-surface-variant mb-4">
              Chưa có kết nối database nào.
            </p>
            <Link to="/connections" className="text-primary hover:underline">
              Thêm kết nối
            </Link>
          </div>
        ) : (
          <>
            <label className="block text-sm font-medium text-on-surface-variant mb-2">
              Chọn Database
            </label>
            <select
              value={selectedConnection?.id || ""}
              onChange={(e) => {
                const conn = connections.find((c) => c.id === e.target.value);
                if (conn) onSelectConnection(conn);
              }}
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            >
              {connections.map((conn) => (
                <option key={conn.id} value={conn.id}>
                  {conn.name} ({conn.type})
                </option>
              ))}
            </select>

            {selectedConnection && (
              <div className="mt-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-on-surface-variant">
                    Thông tin Database
                  </span>
                  <span
                    className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium ${selectedConnection.status === "connected" ? "bg-green-500/10 text-green-500" : "bg-error/10 text-error"}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${selectedConnection.status === "connected" ? "bg-green-500" : "bg-error"}`}
                    />
                    {selectedConnection.status === "connected"
                      ? "Đã kết nối"
                      : "Lỗi"}
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-on-surface-variant">
                      Loại
                    </p>
                    <p className="mt-1 text-sm text-on-surface capitalize">
                      {selectedConnection.type}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-widest text-on-surface-variant">
                      Máy chủ
                    </p>
                    <p className="mt-1 text-sm text-on-surface font-mono truncate">
                      {selectedConnection.host}:{selectedConnection.port}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-widest text-on-surface-variant">
                      Database
                    </p>
                    <p className="mt-1 text-sm text-on-surface truncate">
                      {selectedConnection.databaseName}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                onClick={onStartBackup}
                disabled={
                  isStarting ||
                  !selectedConnection ||
                  selectedConnection.status !== "connected"
                }
                className="bg-primary text-on-primary px-5 py-2.5 rounded-lg font-headline-sm flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[20px]">
                  play_arrow
                </span>
                {isStarting ? "Đang bắt đầu..." : "Bắt đầu sao lưu"}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Schedule Preview */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
        <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">
          Sao lưu theo lịch
        </h2>
        <p className="text-sm text-on-surface-variant mb-4">
          Chuyển sang tab "Lịch chạy" để tạo lịch sao lưu định kỳ cho kết nối
          này.
        </p>
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
          <p className="text-[11px] uppercase tracking-widest text-on-surface-variant">
            Tiếp theo
          </p>
          <p className="mt-2 text-sm text-on-surface">
            {schedulesCount > 0
              ? `${schedulesCount} lịch đang hoạt động`
              : "Chưa có lịch nào được cấu hình"}
          </p>
        </div>
      </div>
    </div>
  );
}
