import { useState, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

interface DashboardLayoutProps {
  children: ReactNode;
  title?: string;
}

const NAV_ITEMS: Array<{
  path: string;
  label: string;
  icon: string;
  disabled?: boolean;
}> = [
  { path: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { path: "/connections", label: "Connections", icon: "database" },
  { path: "/backups", label: "Backups", icon: "cloud_upload" },
  { path: "/files", label: "Files", icon: "folder" },
  { path: "/restore", label: "Restore", icon: "history" },
  { path: "/settings", label: "Settings", icon: "settings" },
];

export default function DashboardLayout({
  children,
  title,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  function handleNavClick() {
    // Close sidebar on mobile after clicking nav item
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
              WebBackupManager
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
            <button className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors p-2 rounded-lg hover:bg-surface-container-high">
              notifications
            </button>
            <button className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors p-2 rounded-lg hover:bg-surface-container-high">
              help_outline
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
