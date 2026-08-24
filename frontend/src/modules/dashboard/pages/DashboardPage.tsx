import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  dashboardApi,
} from "../../../services/dashboardApi";
import { ApiError } from "../../../services/api";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  DashboardOverview,
  RecentActivity,
  StorageByConnection,
  StorageByTime,
  ConnectionHealthSummary,
} from "../../../shared/types";
import {
  formatFileSize as formatBytes,
  formatRelativeTime,
} from "../../../shared/utils/format";

const ACTIVITY_ICONS: Record<
  string,
  { icon: string; color: string; bg: string }
> = {
  "backup-completed": {
    icon: "check_circle",
    color: "text-green-500",
    bg: "bg-green-500/10",
  },
  "backup-failed": { icon: "error", color: "text-error", bg: "bg-error/10" },
  "backup-dumping": {
    icon: "cloud_upload",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  "restore-completed": {
    icon: "history",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  "restore-failed": { icon: "error", color: "text-error", bg: "bg-error/10" },
};

function getActivityIcon(type: string, status: string) {
  return (
    ACTIVITY_ICONS[`${type}-${status}`] || {
      icon: "schedule",
      color: "text-on-surface-variant",
      bg: "bg-on-surface-variant/10",
    }
  );
}

const DB_TYPE_COLORS: Record<string, string> = {
  postgresql: "#336791",
  mysql: "#00758f",
  mongodb: "#47a248",
  mssql: "#cc2927",
};

export default function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [storageByConnection, setStorageByConnection] = useState<
    StorageByConnection[]
  >([]);
  const [storageByTime, setStorageByTime] = useState<StorageByTime[]>([]);
  const [health, setHealth] = useState<ConnectionHealthSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [overviewRes, activityRes, storageConnRes, storageTimeRes, healthRes] =
        await Promise.all([
          dashboardApi.getOverview(),
          dashboardApi.getRecentActivity(5),
          dashboardApi.getStorageByConnection(),
          dashboardApi.getStorageByTime(7),
          dashboardApi.getHealthSummary(),
        ]);
      setOverview(overviewRes);
      setActivities(activityRes);
      setStorageByConnection(storageConnRes);
      setStorageByTime(storageTimeRes);
      setHealth(healthRes);
    } catch (err) {
      if (err instanceof ApiError) console.error(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  const hasData = overview && overview.totalConnections > 0;

  return (
    <DashboardLayout title="Tổng quan">
      {!hasData && !isLoading ? (
        /* Empty State - Getting Started */
        <div className="space-y-6">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-8">
            <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">
              Chào mừng đến với InfraHub! 👋
            </h1>
            <p className="text-on-surface-variant font-body-md mb-6 max-w-xl">
              Bảo vệ dữ liệu bằng các bản sao lưu tự động, mã hóa và phân phối.
              Hạ tầng của bạn hiện đang trống — hãy bắt đầu bảo mật nó.
            </p>
            <div className="flex gap-4">
              <Link
                to="/connections/new"
                className="bg-primary text-on-primary px-6 py-3 rounded-lg font-headline-sm flex items-center gap-2 active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[20px]">
                  add
                </span>
                Bắt đầu
              </Link>
              <a
                href="#"
                className="bg-surface-container border border-outline-variant text-on-surface px-6 py-3 rounded-lg font-headline-sm flex items-center gap-2 hover:bg-surface-container-high transition-all"
              >
                <span className="material-symbols-outlined text-[20px]">
                  menu_book
                </span>
                Xem tài liệu
              </a>
            </div>
          </div>

          {/* 3 Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/connections/new"
              className="bg-surface-container-low border border-outline-variant rounded-xl p-6 hover:border-primary/30 transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                  1
                </span>
                <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">
                  database
                </span>
              </div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">
                Thêm kết nối Database
              </h3>
              <p className="text-on-surface-variant text-sm">
                Kết nối môi trường production hoặc staging qua tunnel SSL mã hóa.
              </p>
            </Link>

            <Link
              to="/backups/new"
              className="bg-surface-container-low border border-outline-variant rounded-xl p-6 hover:border-primary/30 transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                  2
                </span>
                <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">
                  backup
                </span>
              </div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">
                Tạo bản sao lưu đầu tiên
              </h3>
              <p className="text-on-surface-variant text-sm">
                Thực hiện snapshot thủ công để xác minh kết nối và toàn vẹn dữ liệu.
              </p>
            </Link>

            <Link
              to="/backups"
              className="bg-surface-container-low border border-outline-variant rounded-xl p-6 hover:border-primary/30 transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                  3
                </span>
                <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">
                  schedule
                </span>
              </div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">
                Thiết lập sao lưu tự động
              </h3>
              <p className="text-on-surface-variant text-sm">
                Cấu hình lịch chạy định kỳ trực tiếp trong quy trình sao lưu.
              </p>
            </Link>
          </div>

          {/* Status Bar */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-8 text-center">
            <span className="material-symbols-outlined text-on-surface-variant/30 text-5xl mb-3">
              bar_chart
            </span>
            <p className="text-on-surface-variant/50 font-label-md text-label-md uppercase tracking-widest">
              ĐANG CHỜ DỮ LIỆU...
            </p>
          </div>
        </div>
      ) : (
        /* Dashboard with Data */
        <div className="space-y-6">
          {/* Overview Cards */}
          {overview && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* DB Connections Card */}
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-on-surface-variant text-sm">
                    Kết nối DB
                  </span>
                  <span className="material-symbols-outlined text-primary">
                    database
                  </span>
                </div>
                <p className="font-headline-lg text-headline-lg text-on-surface">
                  {health?.dbTotal || 0}
                </p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="flex items-center gap-1 text-xs">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-green-500">{health?.dbConnected || 0}</span>
                  </span>
                  <span className="flex items-center gap-1 text-xs">
                    <span className="w-2 h-2 rounded-full bg-red-500" />
                    <span className="text-red-500">{health?.dbDisconnected || 0}</span>
                  </span>
                </div>
              </div>

              {/* SSH Servers Card */}
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-on-surface-variant text-sm">
                    Máy chủ SSH
                  </span>
                  <span className="material-symbols-outlined text-primary">
                    dns
                  </span>
                </div>
                <p className="font-headline-lg text-headline-lg text-on-surface">
                  {health?.sshTotal || 0}
                </p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="flex items-center gap-1 text-xs">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-green-500">{health?.sshConnected || 0}</span>
                  </span>
                  <span className="flex items-center gap-1 text-xs">
                    <span className="w-2 h-2 rounded-full bg-red-500" />
                    <span className="text-red-500">{health?.sshDisconnected || 0}</span>
                  </span>
                </div>
              </div>

              {/* Backups Card */}
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-on-surface-variant text-sm">
                    Bản sao lưu
                  </span>
                  <span className="material-symbols-outlined text-primary">
                    cloud_upload
                  </span>
                </div>
                <p className="font-headline-lg text-headline-lg text-on-surface">
                  {overview.totalBackups}
                </p>
                <p className="text-on-surface-variant text-xs mt-1">
                  Tổng hoàn thành
                </p>
              </div>

              {/* Storage Card */}
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-on-surface-variant text-sm">
                    Lưu trữ
                  </span>
                  <span className="material-symbols-outlined text-primary">
                    storage
                  </span>
                </div>
                <p className="font-headline-lg text-headline-lg text-on-surface">
                  {formatBytes(overview.totalStorageBytes)}
                </p>
                <p className="text-on-surface-variant text-xs mt-1">
                  Đã dùng
                </p>
              </div>
            </div>
          )}

          {/* Health check info */}
          {health && (
            <div className="flex items-center gap-2 text-xs text-on-surface-variant">
              <span className="material-symbols-outlined text-[14px]">schedule</span>
              Kiểm tra lần cuối: {health.lastCheckedAt ? new Date(health.lastCheckedAt).toLocaleString() : 'Chưa có'}
              <span className="text-on-surface-variant/50">• Tự động kiểm tra mỗi 30 phút</span>
            </div>
          )}

          {/* Storage By Connection - Horizontal Bar Chart */}
          {storageByConnection.length > 0 && (() => {
            const maxStorage = Math.max(...storageByConnection.map(s => s.totalSize), 1);
            const totalStorage = storageByConnection.reduce((sum, s) => sum + s.totalSize, 0);

            return (
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">
                    Dung lượng theo Database
                  </h3>
                  <span className="text-on-surface-variant text-sm">
                    Tổng: {formatBytes(totalStorage)}
                  </span>
                </div>

                {/* Bar Chart */}
                <div className="space-y-4">
                  {storageByConnection.map((item) => {
                    const percentage = maxStorage > 0 ? (item.totalSize / maxStorage) * 100 : 0;
                    const color = DB_TYPE_COLORS[item.connectionType] || "#666";

                    return (
                      <div key={item.connectionId} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                            <span className="text-on-surface text-sm font-medium">
                              {item.connectionName}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-on-surface-variant text-xs">
                              {item.backupCount} backups
                            </span>
                            <span className="text-on-surface font-medium text-sm min-w-[80px] text-right">
                              {formatBytes(item.totalSize)}
                            </span>
                          </div>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(percentage, 2)}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-outline-variant">
                  {storageByConnection.map((item) => (
                    <div key={item.connectionId} className="flex items-center gap-1.5">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: DB_TYPE_COLORS[item.connectionType] || "#666" }}
                      />
                      <span className="text-on-surface-variant text-xs">
                        {item.connectionName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Storage Over Time (Simple bar chart) */}
          {storageByTime.length > 0 && (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4">
                Dung lượng theo thời gian (7 ngày)
              </h3>
              <div className="flex gap-3 h-40">
                {storageByTime.map((item, index) => {
                  const maxVal = Math.max(
                    ...storageByTime.map((s) => s.totalSize),
                    1,
                  );
                  // dùng sqrt scale để giảm chênh lệch quá lớn giữa các cột
                  const ratio =
                    maxVal > 0
                      ? Math.sqrt(item.totalSize) / Math.sqrt(maxVal)
                      : 0;
                  const heightPct = Math.max(
                    ratio * 100,
                    item.totalSize > 0 ? 4 : 2,
                  );

                  return (
                    <div
                      key={index}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full group"
                    >
                      <span className="text-[10px] text-on-surface-variant font-medium">
                        {formatBytes(item.totalSize)}
                      </span>

                      {/* track nền - luôn bo đều toàn bộ */}
                      <div className="w-full flex-1 rounded-lg bg-surface-container-highest overflow-hidden flex items-end relative">
                        {/* thanh giá trị - chỉ bo góc trên */}
                        <div
                          className="w-full bg-primary rounded-t-md transition-all duration-500 group-hover:bg-primary/80"
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>

                      <span className="text-[10px] text-on-surface-variant">
                        {new Date(item.date).toLocaleDateString("en", {
                          weekday: "short",
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recent Activity */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">
                Hoạt động gần đây
              </h3>
              <Link
                to="/backups"
                className="text-primary text-sm hover:underline"
              >
                Xem tất cả nhật ký
              </Link>
            </div>
            {activities.length === 0 ? (
              <p className="text-on-surface-variant text-sm text-center py-4">
                Chưa có hoạt động nào
              </p>
            ) : (
              <div className="space-y-3">
                {activities.map((activity) => {
                  const iconInfo = getActivityIcon(
                    activity.type,
                    activity.status,
                  );
                  return (
                    <div
                      key={activity.id}
                      className="flex items-center gap-3 p-3 bg-surface-container-lowest rounded-lg border border-outline-variant"
                    >
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconInfo.bg}`}
                      >
                        <span
                          className={`material-symbols-outlined ${iconInfo.color}`}
                        >
                          {iconInfo.icon}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="text-on-surface text-sm font-medium capitalize">
                          {activity.type === 'backup' ? 'Sao lưu' : 'Khôi phục'}{" "}
                          {activity.status === "completed"
                            ? "thành công"
                            : activity.status === "failed"
                              ? "thất bại"
                              : activity.status}
                        </p>
                        <p className="text-on-surface-variant text-xs">
                          {activity.connectionName}
                          {activity.errorMessage && (
                            <span className="text-error ml-1">
                              • {activity.errorMessage}
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="text-on-surface-variant text-xs">
                        {formatRelativeTime(activity.startedAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
