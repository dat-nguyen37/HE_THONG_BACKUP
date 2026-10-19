import { ReactNode } from "react";
import AlertDropdown from "./AlertDropdown";
import { IconButton } from "./Button";
import { useShell } from "./AppShell";
import { useTheme } from "../hooks/useTheme";

interface DashboardLayoutProps {
  children: ReactNode;
  title?: string;
  /** Dòng phụ dưới tiêu đề (vd. "Cập nhật 2 phút trước") */
  subtitle?: ReactNode;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

/**
 * Thanh tiêu đề + vùng nội dung của một trang. Sidebar nằm ở AppShell (layout route),
 * nên mỗi trang chỉ vẽ phần này — đổi trang không vẽ lại menu.
 */
export default function DashboardLayout({ children, title, subtitle, onRefresh, isRefreshing = false }: DashboardLayoutProps) {
  const { openDrawer, openHelp } = useShell();
  const { theme, toggle } = useTheme();

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 h-16 px-4 sm:px-6 bg-background/80 backdrop-blur-md border-b border-outline-variant">
        <div className="flex items-center gap-2 min-w-0">
          <IconButton icon="menu" label="Mở menu" className="md:hidden -ml-2" onClick={openDrawer} />
          <div className="min-w-0 animate-fade-in">
            {title && <h1 className="text-headline-md text-on-surface truncate">{title}</h1>}
            {subtitle && <p className="text-body-sm text-outline truncate -mt-0.5">{subtitle}</p>}
          </div>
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
          <IconButton
            icon={theme === "dark" ? "light_mode" : "dark_mode"}
            label={theme === "dark" ? "Chuyển giao diện sáng" : "Chuyển giao diện tối"}
            onClick={toggle}
          />
          <AlertDropdown />
          <IconButton icon="help" label="Hướng dẫn" onClick={openHelp} />
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 animate-fade-up">{children}</main>
    </>
  );
}
