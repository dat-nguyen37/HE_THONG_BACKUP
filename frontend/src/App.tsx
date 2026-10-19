import { ComponentType, lazy, LazyExoticComponent, Suspense, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import QueryClientProvider from "./shared/providers/QueryClientProvider";
import AppShell from "./shared/components/AppShell";
import LoginPage from "./modules/auth/pages/LoginPage";

/** React.lazy + hàm preload để tải trước chunk khi rê chuột vào menu */
type PreloadablePage = LazyExoticComponent<ComponentType<any>> & { preload: () => Promise<unknown> };

function lazyPage(factory: () => Promise<{ default: ComponentType<any> }>): PreloadablePage {
  const page = lazy(factory) as PreloadablePage;
  page.preload = factory;
  return page;
}

// Trang công khai (trừ Login — trang đầu tiên khi chưa đăng nhập, để trong bundle chính)
const ForgotPasswordPage = lazyPage(() => import("./modules/auth/pages/ForgotPasswordPage"));
const ResetPasswordPage = lazyPage(() => import("./modules/auth/pages/ResetPasswordPage"));
const ResetPasswordSuccessPage = lazyPage(() => import("./modules/auth/pages/ResetPasswordSuccessPage"));

// Trang cần đăng nhập — mỗi trang một chunk
const DashboardPage = lazyPage(() => import("./modules/dashboard/pages/DashboardPage"));
const ConnectionsPage = lazyPage(() => import("./modules/connections/pages/ConnectionsPage"));
const ConnectionDetailPage = lazyPage(() => import("./modules/connections/pages/ConnectionDetailPage"));
const BackupsSyncPage = lazyPage(() => import("./modules/backups/pages/BackupsSyncPage"));
const BackupDetailPage = lazyPage(() => import("./modules/backups/pages/BackupDetailPage"));
const FilesPage = lazyPage(() => import("./modules/files/pages/FilesPage"));
const FileDetailPage = lazyPage(() => import("./modules/files/pages/FileDetailPage"));
const RestorePage = lazyPage(() => import("./modules/restore/pages/RestorePage"));
const RestoreDetailPage = lazyPage(() => import("./modules/restore/pages/RestoreDetailPage"));
const SettingsPage = lazyPage(() => import("./modules/settings/pages/SettingsPage"));
const AlertsPage = lazyPage(() => import("./modules/logs/pages/AlertsPage"));
const ServersPage = lazyPage(() => import("./modules/servers/pages/ServersPage"));
const ServerDetailPage = lazyPage(() => import("./modules/servers/pages/ServerDetailPage"));

/** Mục menu → các trang nên tải trước (trang danh sách + trang chi tiết hay mở tiếp) */
const PRELOAD_BY_PATH: Record<string, PreloadablePage[]> = {
  "/dashboard": [DashboardPage],
  "/connections": [ConnectionsPage, ConnectionDetailPage],
  "/backups": [BackupsSyncPage, BackupDetailPage],
  "/restores": [RestorePage, RestoreDetailPage],
  "/files": [FilesPage, FileDetailPage],
  "/servers": [ServersPage, ServerDetailPage],
  "/alerts": [AlertsPage],
  "/settings": [SettingsPage],
};

function preloadPath(path: string) {
  PRELOAD_BY_PATH[path]?.forEach((p) => p.preload().catch(() => {}));
}

// Tải ngay chunk của trang đang mở — song song với bước kiểm tra phiên (/auth/me), không nối tiếp
{
  const path = window.location.pathname === "/" ? "/dashboard" : window.location.pathname;
  const key = Object.keys(PRELOAD_BY_PATH).find((k) => path === k || path.startsWith(k + "/"));
  if (key) preloadPath(key);
}

/** Sau khi trang đầu hiện xong, tải nền các trang còn lại lúc trình duyệt rảnh → bấm menu là mở ngay */
function usePreloadIdle() {
  useEffect(() => {
    const run = () => Object.keys(PRELOAD_BY_PATH).forEach(preloadPath);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(run, { timeout: 4000 });
      return () => (window as any).cancelIdleCallback?.(id);
    }
    const t = window.setTimeout(run, 2500);
    return () => window.clearTimeout(t);
  }, []);
}

/** Giống màn chờ trong index.html — chỉ hiện khi tải chunk trang công khai */
function BootSplash() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-background" aria-label="Đang tải">
      <div className="brand-mark h-11 w-11 rounded-lg animate-pulse" />
    </div>
  );
}

function App() {
  usePreloadIdle();

  return (
    <QueryClientProvider>
      <Suspense fallback={<BootSplash />}>
      <Routes>
        {/* Công khai */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/reset-password/success" element={<ResetPasswordSuccessPage />} />

        {/* Cần đăng nhập — AppShell kiểm tra phiên, giữ sidebar, lazy-load nội dung */}
        <Route element={<AppShell onNavIntent={preloadPath} />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/connections" element={<ConnectionsPage />} />
          <Route path="/connections/:id" element={<ConnectionDetailPage />} />
          <Route path="/backups" element={<BackupsSyncPage />} />
          <Route path="/backups/:id" element={<BackupDetailPage />} />
          <Route path="/files" element={<FilesPage />} />
          <Route path="/files/:id" element={<FileDetailPage />} />
          <Route path="/restores" element={<RestorePage />} />
          <Route path="/restores/:id" element={<RestoreDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/servers" element={<ServersPage />} />
          <Route path="/servers/:id" element={<ServerDetailPage />} />
        </Route>

        {/* Đường dẫn cũ → mới */}
        <Route path="/backups/new" element={<Navigate to="/backups" replace />} />
        <Route path="/schedules" element={<Navigate to="/backups?tab=schedules" replace />} />
        <Route path="/filesync" element={<Navigate to="/backups?tab=files" replace />} />
        <Route path="/restore" element={<Navigate to="/restores" replace />} />
        <Route path="/logs" element={<Navigate to="/alerts" replace />} />

        {/* Còn lại → dashboard (AppShell tự chuyển về /login nếu chưa đăng nhập) */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      </Suspense>
    </QueryClientProvider>
  );
}

export default App;
