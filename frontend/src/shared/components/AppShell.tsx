import { createContext, Suspense, useContext, useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Icon from "./Icon";
import Modal from "./Modal";
import { IconButton } from "./Button";
import { Skeleton } from "./States";
import { cn } from "../utils/cn";

interface NavItem {
  path: string;
  label: string;
  icon: string;
  help: string;
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

// Thứ tự & nhóm theo DESIGN.md §6
export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { path: "/dashboard", label: "Tổng quan", icon: "space_dashboard", help: "Thống kê sao lưu, dung lượng, lịch sắp chạy, hoạt động gần đây và tình trạng kết nối." },
    ],
  },
  {
    label: "Dữ liệu",
    items: [
      { path: "/connections", label: "Kết nối CSDL", icon: "database", help: "Thêm, sửa, kiểm tra kết nối PostgreSQL, MySQL, MongoDB, MSSQL." },
      { path: "/backups", label: "Sao lưu & Đồng bộ", icon: "backup", help: "Sao lưu CSDL lên MinIO, đồng bộ file tới kho lưu trữ đích (SFTP/FTP/S3), đặt lịch chạy tự động." },
      { path: "/restores", label: "Khôi phục", icon: "settings_backup_restore", help: "Khôi phục CSDL từ bản sao lưu; luôn chụp snapshot an toàn trước khi ghi đè." },
      { path: "/files", label: "Kho lưu trữ", icon: "folder_open", help: "Xem, tải về, xoá bản sao lưu trên MinIO và cấu hình thời gian lưu giữ." },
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
      { path: "/alerts", label: "Cảnh báo", icon: "notifications", help: "Sao lưu/khôi phục thất bại, CSDL lâu chưa sao lưu, kho sắp đầy (ngưỡng ở Cài đặt → Thông báo); bấm để mở bản ghi liên quan." },
      { path: "/settings", label: "Cài đặt", icon: "settings", help: "SMTP, người nhận email, thông báo, bảo mật tài khoản (mật khẩu, 2FA)." },
    ],
  },
];

const ROLE_LABEL: Record<string, string> = {
  admin: "Quản trị viên",
  user: "Người dùng công ty",
  viewer: "Chỉ xem",
};

interface ShellContextValue {
  openDrawer: () => void;
  openHelp: () => void;
}

const ShellContext = createContext<ShellContextValue>({ openDrawer: () => {}, openHelp: () => {} });

export function useShell() {
  return useContext(ShellContext);
}

interface AppShellProps {
  /** Gọi khi người dùng rê/focus vào mục menu → tải trước chunk của trang */
  onNavIntent?: (path: string) => void;
}

/**
 * Khung ứng dụng cho mọi trang cần đăng nhập: sidebar cố định + vùng nội dung.
 * Đổi trang chỉ thay vùng nội dung (lazy + Suspense) — sidebar không vẽ lại, không có màn chờ toàn trang.
 */
export default function AppShell({ onNavIntent }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  // Đóng drawer khi đổi trang
  useEffect(() => setDrawerOpen(false), [location.pathname]);

  if (!isLoading && !isAuthenticated) return <Navigate to="/login" replace />;

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  function isActive(item: NavItem) {
    const p = location.pathname;
    return p === item.path || p.startsWith(item.path + "/");
  }

  const sidebar = (
    <>
      {/* Logo */}
      <div className="flex items-center gap-2.5 h-16 px-5 md:max-lg:justify-center md:max-lg:px-0 shrink-0">
        <div className="brand-mark h-9 w-9 rounded-lg flex items-center justify-center shrink-0 shadow-md shadow-primary-container/30">
          <Icon name="shield" size={20} filled />
        </div>
        <div className="md:max-lg:hidden leading-tight">
          <p className="text-headline-sm text-on-surface">InfraHub</p>
          <p className="text-label-sm text-outline font-medium">Backup Manager</p>
        </div>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-1" aria-label="Điều hướng chính">
        {NAV_GROUPS.map((group, gi) => (
          <div key={gi} className="flex flex-col gap-0.5">
            {group.label && (
              <>
                <p className="px-3 pt-4 pb-1.5 text-label-sm uppercase tracking-wider text-outline md:max-lg:hidden">{group.label}</p>
                <div className="hidden md:max-lg:block my-2 mx-3 border-t border-outline-variant" />
              </>
            )}
            {group.items.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onMouseEnter={() => onNavIntent?.(item.path)}
                  onFocus={() => onNavIntent?.(item.path)}
                  aria-current={active ? "page" : undefined}
                  title={item.label}
                  className={cn(
                    "group relative flex items-center gap-3 h-10 px-3 rounded-md text-label-lg transition-all duration-150",
                    "md:max-lg:justify-center md:max-lg:px-0",
                    active
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface",
                  )}
                >
                  {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-primary md:max-lg:hidden" aria-hidden="true" />}
                  <Icon
                    name={item.icon}
                    size={20}
                    filled={active}
                    className={cn("transition-transform duration-150", !active && "group-hover:scale-110")}
                  />
                  <span className="md:max-lg:hidden truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Người dùng + đăng xuất */}
      <div className="p-3 shrink-0">
        <div className="flex items-center gap-2.5 p-2 rounded-lg bg-surface-container md:max-lg:justify-center md:max-lg:bg-transparent">
          {user ? (
            <div
              className="h-9 w-9 rounded-full bg-gradient-to-br from-primary-container to-tertiary text-white flex items-center justify-center shrink-0 text-label-lg uppercase"
              title={user.username}
            >
              {user.username?.charAt(0) || <Icon name="person" size={18} />}
            </div>
          ) : (
            <Skeleton className="h-9 w-9 rounded-full shrink-0" />
          )}
          <div className="min-w-0 flex-1 md:max-lg:hidden">
            {user ? (
              <>
                <p className="text-label-lg text-on-surface truncate">{user.username}</p>
                <p className="text-body-sm text-outline truncate" title={user.companyName ?? undefined}>
                  {user.role !== "admin" && user.companyName ? user.companyName : (ROLE_LABEL[user.role ?? ""] ?? user.role)}
                </p>
              </>
            ) : (
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-3 w-14" />
              </div>
            )}
          </div>
          <IconButton icon="logout" label="Đăng xuất" size="sm" onClick={handleLogout} className="md:max-lg:hidden" disabled={!user} />
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title="Đăng xuất"
          className="hidden md:max-lg:flex w-full h-9 mt-1 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
        >
          <Icon name="logout" size={20} />
        </button>
      </div>
    </>
  );

  return (
    <ShellContext.Provider value={{ openDrawer: () => setDrawerOpen(true), openHelp: () => setHelpOpen(true) }}>
      <div className="min-h-screen bg-background">
        {/* Drawer (mobile) */}
        {drawerOpen && (
          <div className="fixed inset-0 bg-scrim/40 backdrop-blur-[2px] z-40 md:hidden animate-fade-in" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
        )}

        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex flex-col bg-surface-container-low border-r border-outline-variant",
            "w-[248px] md:w-[72px] lg:w-[248px] transition-transform duration-200 ease-out",
            drawerOpen ? "translate-x-0 shadow-pop" : "-translate-x-full md:translate-x-0",
          )}
        >
          {sidebar}
        </aside>

        <div className="md:pl-[72px] lg:pl-[248px] flex flex-col min-h-screen">
          {isLoading ? (
            <PageSkeleton />
          ) : (
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          )}
        </div>

        <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Hướng dẫn nhanh" description="InfraHub — sao lưu, khôi phục và đồng bộ dữ liệu nội bộ" size="lg">
          <ul className="grid sm:grid-cols-2 gap-2">
            {NAV_GROUPS.flatMap((g) => g.items).map((item) => (
              <li key={item.path} className="flex items-start gap-3 p-3 rounded-lg bg-surface-container border border-outline-variant">
                <span className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Icon name={item.icon} size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-label-lg text-on-surface">{item.label}</p>
                  <p className="text-body-sm text-on-surface-variant">{item.help}</p>
                </div>
              </li>
            ))}
          </ul>
        </Modal>
      </div>
    </ShellContext.Provider>
  );
}

/** Khung trang đang tải: thanh tiêu đề + vài khối — giữ đúng bố cục để không giật khi nội dung hiện ra */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải trang">
      <div className="h-16 flex items-center px-4 sm:px-6 border-b border-outline-variant">
        <Skeleton className="h-6 w-40" />
      </div>
      <div className="w-full max-w-[1440px] mx-auto p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[108px] rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-lg" />
      </div>
    </div>
  );
}
