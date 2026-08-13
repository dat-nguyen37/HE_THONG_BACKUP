import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import ResetPasswordSuccessPage from "./pages/ResetPasswordSuccessPage";
import DashboardPage from "./pages/DashboardPage";
import ConnectionsPage from "./pages/ConnectionsPage";
import ConnectionDetailPage from "./pages/ConnectionDetailPage";
import BackupsListPage from "./pages/BackupsListPage";
import BackupDetailPage from "./pages/BackupDetailPage";
import FilesPage from "./modules/files/pages/FilesPage";
import FileDetailPage from "./modules/files/pages/FileDetailPage";
import RestorePage from "./modules/restore/pages/RestorePage";
import RestoreDetailPage from "./modules/restore/pages/RestoreDetailPage";
import SettingsPage from "./pages/SettingsPage";
import LogsPage from "./modules/logs/pages/LogsPage";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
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
            <BackupsListPage />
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
        path="/restore"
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
        path="/logs"
        element={
          <ProtectedRoute>
            <LogsPage />
          </ProtectedRoute>
        }
      />

      {/* Redirect root to login */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
