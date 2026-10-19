import { useState, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import AlertDropdown from "./AlertDropdown";
import Icon from "./Icon";
import Modal from "./Modal";
import { IconButton } from "./Button";
import { cn } from "../utils/cn";

interface NavItem {
  path: string;
  label: string;
  icon: string;
  /** Các đường dẫn khác cũng tính là mục này (trang chi tiết) */
  match?: string[];
  help: string;
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

// Thứ tự & nhóm theo DESIGN.md §6
const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { path: "/dashboard", label: "Tổng quan", icon: "dashboard", help: "Thống kê sao lưu, dung lượng, hoạt động gần đây và tình trạng kết nối." },
    ],
  },
  {
    label: "Dữ liệu",
    items: [
      { path: "/connections", label: "Kết nối CSDL", icon: "database", help: "Thêm, sửa, kiểm tra kết nối PostgreSQL, MySQL, MongoDB, MSSQL." },
      { path: "/backups", label: "Sao lưu & Đồng bộ", icon: "backup", help: "Sao lưu CSDL lên MinIO, đồng bộ file tới kho lưu trữ đích (SFTP/FTP/S3), đặt lịch chạy tự động." },
      { path: "/restores", label: "Khôi phục", icon: "settings_backup_restore", help: "Khôi phục CSDL từ bản sao lưu; luôn chụp snapshot an toàn trước khi ghi đè." },
      { path: "/files", label: "Kho lưu trữ", icon: "folder", help: "Xem, tải về, xoá bản sao lưu trên MinIO và cấu hình thời gian lưu giữ." },
    ],
  },
  {
    label: "Hạ tầng",
    items: [
      { path: "/servers", label: "Máy chủ SSH", icon: "dns", help: "Kết nối máy chủ qua SSH, xem tài nguyên, quản lý Docker container và log." },
    ],
  },
  {
    label: "Hệ thống",
    items: [
      { path: "/alerts", label: "Cảnh báo", icon: "notifications", help: "Cảnh báo khi sao lưu hoặc khôi phục thất bại; bấm để mở bản ghi liên quan." },
      { path: "/settings", label: "Cài đặt", icon: "settings", help: "SMTP, người nhận email, thông báo, bảo mật tài khoản (mật khẩu, 2FA)." },
    ],
  },
];

const ROLE_LABEL: Record<string, string> = { admin: "Quản trị viên", viewer: "Chỉ xem" };

interface DashboardLayoutProps {
  children: ReactNode;
  title?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function DashboardLayout({ children, title, onRefresh, isRefreshing = false }: DashboardLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  function isActive(item: NavItem) {
    const p = location.pathname;
    return [item.path, ...(item.match ?? [])].some((base) => p === base || p.startsWith(base + "/"));
  }

  const sidebar = (
    <>
      {/* Logo */}
      <div className="flex items-center gap-2.5 h-16 px-4 md:max-lg:justify-center md:max-lg:px-0 border-b border-outline-variant shrink-0">
        <div className="h-8 w-8 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
          <Icon name="shield" size={18} filled />
        </div>
        <span className="text-headline-sm text-on-surface md:max-lg:hidden">InfraHub</span>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 flex flex-col gap-1" aria-label="Điều hướng chính">
        {NAV_GROUPS.map((group, gi) => (
          <div key={gi} className="flex flex-col gap-0.5">
            {group.label && (
              <>
                <p className="px-3 pt-3 pb-1 text-label-sm uppercase tracking-wider text-outline md:max-lg:hidden">{group.label}</p>
                <div className="hidden md:max-lg:block my-2 mx-3 border-t border-outline-variant" />
              </>
            )}
            {group.items.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setDrawerOpen(false)}
                  aria-current={active ? "page" : undefined}
                  title={item.label}
                  className={cn(
                    "flex items-center gap-3 h-9 px-3 rounded-md text-label-lg transition-colors duration-150",
                    "md:max-lg:justify-center md:max-lg:px-0",
                    active
                      ? "bg-surface-container-high text-on-surface"
                      : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
                  )}
                >
                  <Icon name={item.icon} size={20} filled={active} className={active ? "text-primary" : undefined} />
                  <span className="md:max-lg:hidden truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Người dùng + đăng xuất */}
      <div className="border-t border-outline-variant p-2 shrink-0">
        <div className="flex items-center gap-2.5 px-2 py-2 md:max-lg:justify-center md:max-lg:px-0">
          <div
            className="h-8 w-8 rounded-full bg-surface-container-highest text-on-surface-variant flex items-center justify-center shrink-0 text-label-lg uppercase"
            title={user?.username}
          >
            {user?.username?.charAt(0) || <Icon name="person" size={18} />}
          </div>
          <div className="min-w-0 flex-1 md:max-lg:hidden">
            <p className="text-label-lg text-on-surface truncate">{user?.username}</p>
            <p className="text-body-sm text-outline truncate">{ROLE_LABEL[user?.role ?? ""] ?? user?.role}</p>
          </div>
          <IconButton icon="logout" label="Đăng xuất" size="sm" onClick={handleLogout} className="md:max-lg:hidden" />
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title="Đăng xuất"
          className="hidden md:max-lg:flex w-full h-9 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
        >
          <Icon name="logout" size={20} />
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Drawer (mobile) */}
      {drawerOpen && <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setDrawerOpen(false)} aria-hidden="true" />}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-surface-container-low border-r border-outline-variant",
          "w-[240px] md:w-16 lg:w-[240px] transition-transform duration-200 ease-out",
          drawerOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        )}
      >
        {sidebar}
      </aside>

      <div className="md:pl-16 lg:pl-[240px] flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 h-16 px-4 sm:px-6 bg-background border-b border-outline-variant">
          <div className="flex items-center gap-2 min-w-0">
            <IconButton icon="menu" label="Mở menu" className="md:hidden -ml-2" onClick={() => setDrawerOpen(true)} />
            {title && <h1 className="text-headline-md text-on-surface truncate">{title}</h1>}
          </div>
          <div className="flex items-center gap-1">
            {onRefresh && (
              <IconButton
                icon="refresh"
                label="Tải lại dữ liệu"
                onClick={onRefresh}
                disabled={isRefreshing}
                className={isRefreshing ? "[&>span]:animate-spin" : undefined}
              />
            )}
            <AlertDropdown />
            <IconButton icon="help" label="Hướng dẫn" onClick={() => setHelpOpen(true)} />
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6">{children}</main>
      </div>

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Hướng dẫn nhanh" description="InfraHub — sao lưu, khôi phục và đồng bộ dữ liệu nội bộ" size="lg">
        <ul className="flex flex-col gap-2">
          {NAV_GROUPS.flatMap((g) => g.items).map((item) => (
            <li key={item.path} className="flex items-start gap-3 p-3 rounded-md bg-surface-container-low border border-outline-variant">
              <Icon name={item.icon} size={20} className="text-primary mt-0.5" />
              <div className="min-w-0">
                <p className="text-label-lg text-on-surface">{item.label}</p>
                <p className="text-body-sm text-on-surface-variant">{item.help}</p>
              </div>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
