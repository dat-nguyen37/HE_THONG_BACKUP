import { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { DashboardInsights, DashboardOverview } from "../../../services/dashboardApi";
import { formatFileSize, formatNumber } from "../../../shared/utils/format";
import { useCountUp } from "../../../shared/hooks/useCountUp";
import Icon from "../../../shared/components/Icon";
import { Sparkline } from "../../../shared/components/Charts";
import { Skeleton } from "../../../shared/components/States";
import { cn } from "../../../shared/utils/cn";

type Accent = "primary" | "success" | "warning" | "error" | "tertiary";

const ACCENT: Record<Accent, { tile: string; color: string }> = {
  primary: { tile: "bg-primary/10 text-primary", color: "rgb(var(--c-primary-container))" },
  success: { tile: "bg-success/10 text-success", color: "rgb(var(--c-success))" },
  warning: { tile: "bg-warning/10 text-warning", color: "rgb(var(--c-warning))" },
  error: { tile: "bg-error/10 text-error", color: "rgb(var(--c-error))" },
  tertiary: { tile: "bg-tertiary/10 text-tertiary", color: "rgb(var(--c-tertiary))" },
};

interface KpiCardProps {
  label: string;
  icon: string;
  accent: Accent;
  to: string;
  /** undefined → skeleton (khối này chưa có dữ liệu, các khối khác vẫn hiện) */
  value: ReactNode | undefined;
  footer?: ReactNode;
  aside?: ReactNode;
}

function KpiCard({ label, icon, accent, to, value, footer, aside }: KpiCardProps) {
  const a = ACCENT[accent];
  return (
    <Link
      to={to}
      className="group relative overflow-hidden bg-surface-container-low border border-outline-variant rounded-lg shadow-card p-4 sm:p-5 flex flex-col gap-3 min-w-0 transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 hover:border-outline/30"
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn("h-10 w-10 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105", a.tile)}>
          <Icon name={icon} size={22} filled />
        </span>
        {aside}
      </div>
      <div className="min-w-0">
        <p className="text-body-sm text-on-surface-variant truncate">{label}</p>
        {value === undefined ? (
          <Skeleton className="h-8 w-24 mt-1" />
        ) : (
          <p className="text-headline-lg-mobile sm:text-headline-lg text-on-surface tabular-nums truncate font-semibold">{value}</p>
        )}
      </div>
      <div className="text-body-sm text-on-surface-variant min-h-[18px]">{value === undefined ? <Skeleton className="h-3 w-28" /> : footer}</div>
    </Link>
  );
}

/** Số đếm chạy lên; format tuỳ loại */
function CountUp({ value, format = formatNumber }: { value: number; format?: (n: number) => string }) {
  const v = useCountUp(value);
  return <>{format(Math.round(v))}</>;
}

function MiniBar({ pct, color }: { pct: number; color: string }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-surface-container-highest overflow-hidden mt-1.5">
      <div className="h-full rounded-full origin-left animate-grow-x" style={{ width: `${Math.min(100, Math.max(pct, pct > 0 ? 2 : 0))}%`, backgroundColor: color }} />
    </div>
  );
}

interface Props {
  overview: DashboardOverview | undefined;
  insights: DashboardInsights | undefined;
}

export default function KpiCards({ overview, insights }: Props) {
  const rate = insights?.backups.successRate ?? null;
  const rateAccent: Accent = rate === null ? "success" : rate >= 95 ? "success" : rate >= 80 ? "warning" : "error";
  const usedPct = insights && insights.storage.capacityBytes > 0 ? (insights.storage.usedBytes / insights.storage.capacityBytes) * 100 : 0;
  const unread = overview?.unreadAlerts ?? 0;

  return (
    <div className="grid grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 stagger">
      <KpiCard
        label="Bản sao lưu"
        icon="backup"
        accent="primary"
        to="/files"
        value={overview ? <CountUp value={overview.totalBackups} /> : undefined}
        aside={insights && insights.trend.some((t) => t.completed > 0) && <Sparkline values={insights.trend.map((t) => t.completed)} width={96} height={32} />}
        footer={
          overview && (
            <>
              <span className={cn("font-medium", overview.backupsLast24h > 0 ? "text-success" : "text-on-surface-variant")}>
                +{formatNumber(overview.backupsLast24h)}
              </span>{" "}
              trong 24 giờ qua
            </>
          )
        }
      />
      <KpiCard
        label={`Tỉ lệ thành công · ${insights?.days ?? 14} ngày`}
        icon="verified"
        accent={rateAccent}
        to="/backups"
        value={insights ? rate === null ? "—" : <CountUp value={rate * 10} format={(n) => `${(n / 10).toLocaleString("vi-VN")}%`} /> : undefined}
        footer={
          insights &&
          (insights.backups.completed + insights.backups.failed === 0 ? (
            "Chưa có lần sao lưu nào"
          ) : (
            <>
              {formatNumber(insights.backups.completed)} thành công
              {insights.backups.failed > 0 && <span className="text-error"> · {formatNumber(insights.backups.failed)} thất bại</span>}
            </>
          ))
        }
      />
      <KpiCard
        label="Dung lượng đã dùng"
        icon="hard_drive"
        accent="tertiary"
        to="/files"
        value={overview ? <CountUp value={overview.totalStorageBytes} format={formatFileSize} /> : undefined}
        footer={
          insights ? (
            <div>
              <span>
                {usedPct < 0.1 && usedPct > 0 ? "<0,1" : usedPct.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% của {formatFileSize(insights.storage.capacityBytes)}
              </span>
              <MiniBar pct={usedPct} color={usedPct > 85 ? ACCENT.error.color : usedPct > 70 ? ACCENT.warning.color : ACCENT.tertiary.color} />
            </div>
          ) : (
            "Tổng các bản sao lưu"
          )
        }
      />
      <KpiCard
        label="Cảnh báo chưa đọc"
        icon={unread > 0 ? "notification_important" : "notifications"}
        accent={unread > 0 ? "warning" : "success"}
        to="/alerts"
        value={overview ? <CountUp value={unread} /> : undefined}
        aside={unread > 0 ? <span className="relative flex h-2.5 w-2.5"><span className="absolute inset-0 rounded-full bg-warning animate-ping-soft" /><span className="relative h-2.5 w-2.5 rounded-full bg-warning" /></span> : undefined}
        footer={unread > 0 ? <span className="text-primary group-hover:underline">Xem cảnh báo →</span> : "Không có gì cần xử lý"}
      />
    </div>
  );
}
