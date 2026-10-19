import { Routes, Route, Navigate } from "react-router-dom";
import QueryClientProvider from "./shared/providers/QueryClientProvider";
import LoginPage from "./modules/auth/pages/LoginPage";
import ForgotPasswordPage from "./modules/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "./modules/auth/pages/ResetPasswordPage";
import ResetPasswordSuccessPage from "./modules/auth/pages/ResetPasswordSuccessPage";
import DashboardPage from "./modules/dashboard/pages/DashboardPage";
import ConnectionsPage from "./modules/connections/pages/ConnectionsPage";
import ConnectionDetailPage from "./modules/connections/pages/ConnectionDetailPage";
import BackupsSyncPage from "./modules/backups/pages/BackupsSyncPage";
import BackupDetailPage from "./modules/backups/pages/BackupDetailPage";
import FilesPage from "./modules/files/pages/FilesPage";
import FileDetailPage from "./modules/files/pages/FileDetailPage";
import RestorePage from "./modules/restore/pages/RestorePage";
import RestoreDetailPage from "./modules/restore/pages/RestoreDetailPage";
import SettingsPage from "./modules/settings/pages/SettingsPage";
import AlertsPage from "./modules/logs/pages/AlertsPage";
import ServersPage from "./modules/servers/pages/ServersPage";
import ServerDetailPage from "./modules/servers/pages/ServerDetailPage";
import ProtectedRoute from "./shared/components/ProtectedRoute";

function App() {
  return (
    <QueryClientProvider>
      <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/reset-password/success"
        element={<ResetPasswordSuccessPage />}
      />

      {/* Protected routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/connections"
        element={
          <ProtectedRoute>
            <ConnectionsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/connections/:id"
        element={
          <ProtectedRoute>
            <ConnectionDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/backups"
        element={
          <ProtectedRoute>
            <BackupsSyncPage />
          </ProtectedRoute>
        }
      />
      <Route path="/backups/new" element={<Navigate to="/backups" replace />} />
      <Route
        path="/backups/:id"
        element={
          <ProtectedRoute>
            <BackupDetailPage />
          </ProtectedRoute>
        }
      />
      <Route path="/schedules" element={<Navigate to="/backups" replace />} />
      <Route
        path="/files"
        element={
          <ProtectedRoute>
            <FilesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/files/:id"
        element={
          <ProtectedRoute>
            <FileDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/restores"
        element={
          <ProtectedRoute>
            <RestorePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/restores/:id"
        element={
          <ProtectedRoute>
            <RestoreDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/alerts"
        element={
          <ProtectedRoute>
            <AlertsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/servers"
        element={
          <ProtectedRoute>
            <ServersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/servers/:id"
        element={
          <ProtectedRoute>
            <ServerDetailPage />
          </ProtectedRoute>
        }
      />

      {/* Đường dẫn cũ → mới */}
      <Route path="/filesync" element={<Navigate to="/backups?tab=files" replace />} />
      <Route path="/restore" element={<Navigate to="/restores" replace />} />
      <Route path="/logs" element={<Navigate to="/alerts" replace />} />

      {/* Còn lại → dashboard (ProtectedRoute tự chuyển về /login nếu chưa đăng nhập) */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </QueryClientProvider>
  );
}

export default App;
