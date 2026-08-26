import { useState, useEffect, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import AlertDropdown from "./AlertDropdown";
import { alertsApi } from "../../services/alertsApi";

const HELP_SECTIONS = [
  {
    title: "Tổng quan",
    icon: "dashboard",
    description: "Xem tổng quan hệ thống sao lưu. Thống kê, hoạt động gần đây và dung lượng lưu trữ.",
  },
  {
    title: "Kết nối",
    icon: "database",
    description: "Quản lý kết nối database. Thêm, sửa, xóa kết nối PostgreSQL, MySQL, MongoDB, MSSQL.",
  },
  {
    title: "Sao lưu",
    icon: "cloud_upload",
    description: "Tạo và quản lý bản sao lưu. Sao lưu thủ công hoặc lên lịch tự động.",
  },
  {
    title: "Files",
    icon: "folder",
    description: "Quản lý file sao lưu trên MinIO. Xem chi tiết, tải xuống hoặc xóa file.",
  },
  {
    title: "Khôi phục",
    icon: "history",
    description: "Khôi phục database từ file sao lưu. Chọn bản sao lưu và database đích.",
  },
  {
    title: "Đồng bộ",
    icon: "sync",
    description: "Đồng bộ file từ nguồn cloud (SFTP, FTP, S3) đến máy đích. Cấu hình quy tắc, lịch chạy và xem lịch sử.",
  },
  {
    title: "Máy chủ SSH",
    icon: "dns",
    description: "Quản lý kết nối SSH đến máy chủ từ xa. Quản lý Docker container, theo dõi log, quản lý file system.",
  },
  {
    title: "Cài đặt",
    icon: "settings",
    description: "Cấu hình ứng dụng: thông báo email, SMTP, xác thực 2 lớp (2FA).",
  },
];

interface DashboardLayoutProps {
  children: ReactNode;
  title?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const NAV_ITEMS: Array<{
  path: string;
  label: string;
  icon: string;
  disabled?: boolean;
}> = [
  { path: "/dashboard", label: "Tổng quan", icon: "dashboard" },
  { path: "/connections", label: "Kết nối", icon: "database" },
  { path: "/backups", label: "Sao lưu & Đồng bộ", icon: "cloud_upload" },
  { path: "/files", label: "Files", icon: "folder" },
  { path: "/restore", label: "Khôi phục", icon: "history" },
  { path: "/servers", label: "Máy chủ SSH", icon: "dns" },
  { path: "/logs", label: "Nhật ký", icon: "description" },
  { path: "/settings", label: "Cài đặt", icon: "settings" },
];

export default function DashboardLayout({
  children,
  title,
  onRefresh,
  isRefreshing = false,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [unreadAlertCount, setUnreadAlertCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    loadUnreadCount();
  }, []);

  async function loadUnreadCount() {
    try {
      const count = await alertsApi.getUnreadCount();
      setUnreadAlertCount(count);
    } catch (err) {
      // Ignore errors
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  function handleNavClick() {
    setSidebarOpen(false);
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full z-50 w-[240px] bg-surface-container-low border-r border-outline-variant transform transition-transform duration-200 ease-in-out lg:translate-x-0 flex flex-col ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-outline-variant">
          <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
            <span
              className="material-symbols-outlined text-primary"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              shield_with_heart
            </span>
          </div>
          <div>
            <p className="font-headline-sm text-headline-sm font-bold text-primary">
              InfraHub
            </p>
            <p className="text-[10px] text-on-surface-variant">
              Infrastructure v2.4.0
            </p>
          </div>
        </div>

        {/* User Info */}
        <div className="px-6 py-4 border-b border-outline-variant">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-surface-container-highest flex items-center justify-center">
              <span className="material-symbols-outlined text-on-surface-variant text-lg">
                person
              </span>
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface font-medium">
                {user?.username || "Admin"}
              </p>
              <p className="text-[10px] text-on-surface-variant capitalize">
                {user?.role || "Administrator"}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive =
              location.pathname === item.path ||
              location.pathname.startsWith(item.path + "/");
            return (
              <Link
                key={item.path}
                to={item.disabled ? "#" : item.path}
                onClick={handleNavClick}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  item.disabled
                    ? "opacity-40 cursor-not-allowed"
                    : isActive
                      ? "bg-primary/10 text-primary"
                      : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={
                    isActive ? { fontVariationSettings: "'FILL' 1" } : undefined
                  }
                >
                  {item.icon}
                </span>
                <span className="font-label-md text-label-md">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Logout - pushed to bottom */}
        <div className="px-3 py-4 border-t border-outline-variant mt-auto">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface rounded-lg transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">
              logout
            </span>
            <span className="font-label-md text-label-md">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-[240px] flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 sm:px-6 bg-surface-container-low/80 backdrop-blur-md border-b border-outline-variant">
          <div className="flex items-center gap-4">
            {/* Mobile menu button */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors p-2 rounded-lg hover:bg-surface-container-high"
            >
              menu
            </button>
            {/* Breadcrumb / Title */}
            <div>
              {title && (
                <h1 className="font-headline-md text-headline-md text-on-surface">
                  {title}
                </h1>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Reload button - hiện khi page truyền onRefresh */}
            {onRefresh && (
              <button
                id="page-refresh-btn"
                onClick={onRefresh}
                disabled={isRefreshing}
                title="Tải lại dữ liệu"
                className={`material-symbols-outlined text-on-surface-variant hover:text-primary transition-all p-2 rounded-lg hover:bg-surface-container-high disabled:opacity-50 disabled:cursor-not-allowed ${
                  isRefreshing ? "animate-spin" : ""
                }`}
              >
                refresh
              </button>
            )}
            <AlertDropdown
              unreadCount={unreadAlertCount}
              onCountChange={setUnreadAlertCount}
            />
            <button
              onClick={() => setShowHelpModal(true)}
              className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors p-2 rounded-lg hover:bg-surface-container-high"
            >
              help_outline
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 overflow-auto">{children}</main>
      </div>

      {/* Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 w-full max-w-2xl mx-4 shadow-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary text-[28px]">help_outline</span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">InfraHub Help</h2>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="material-symbols-outlined text-on-surface-variant hover:text-on-surface transition-colors"
              >
                close
              </button>
            </div>

            <p className="text-on-surface-variant text-sm mb-6">
              Welcome to InfraHub - a powerful database backup and recovery solution.
              Here's what you can do with each feature:
            </p>

            <div className="space-y-4">
              {HELP_SECTIONS.map((section) => (
                <div
                  key={section.title}
                  className="flex items-start gap-4 p-4 bg-surface-container-highest rounded-lg"
                >
                  <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-primary/10 flex-shrink-0">
                    <span className="material-symbols-outlined text-primary text-[20px]">
                      {section.icon}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-label-lg text-label-lg text-on-surface mb-1">
                      {section.title}
                    </h3>
                    <p className="text-on-surface-variant text-sm">
                      {section.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-outline-variant">
              <p className="text-on-surface-variant text-xs text-center">
                InfraHub v2.4.0 • Secure Database Backup Solution
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
