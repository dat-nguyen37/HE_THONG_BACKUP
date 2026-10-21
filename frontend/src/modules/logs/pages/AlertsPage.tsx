import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { Alert } from "../../../services/alertsApi";
import { useAlerts, useAlertStats, useMarkAsRead, useMarkAllAsRead, useDismissAlert, useUnreadCount } from "../hooks/useAlerts";
import StatStrip from "../../../shared/components/StatStrip";
import PageHeader from "../../../shared/components/PageHeader";
import Tabs from "../../../shared/components/Tabs";
import Button, { IconButton } from "../../../shared/components/Button";
import Pagination from "../../../shared/components/Pagination";
import Icon from "../../../shared/components/Icon";
import { SEVERITY_META } from "../../../shared/components/AlertDropdown";
import { EmptyState, ErrorState, SkeletonRows } from "../../../shared/components/States";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { cn } from "../../../shared/utils/cn";

type Filter = "all" | "unread" | "error" | "warning" | "info";
const PAGE_SIZE = 15;

function relatedLink(a: Alert): string | null {
  if (a.backupId) return `/backups/${a.backupId}`;
  if (a.restoreId) return `/restores/${a.restoreId}`;
  if (a.connectionId) return `/connections/${a.connectionId}`;
  return null;
}

export default function AlertsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(filter === "unread" ? { unreadOnly: true } : {}),
    ...(["error", "warning", "info"].includes(filter) ? { severity: filter } : {}),
  };
  const alertsQuery = useAlerts(params);
  const unreadQuery = useUnreadCount();
  const statsQuery = useAlertStats();
  const stats = statsQuery.data;
  const markAsRead = useMarkAsRead();
  const markAll = useMarkAllAsRead();
  const dismiss = useDismissAlert();

  const data = alertsQuery.data;
  const unread = unreadQuery.data ?? 0;

  function open(a: Alert) {
    if (!a.isRead) markAsRead.mutate(a.id);
    const to = relatedLink(a);
    if (to) navigate(to);
  }

  return (
    <DashboardLayout
      title="Cảnh báo"
      onRefresh={() => {
        alertsQuery.refetch();
        statsQuery.refetch();
      }}
      isRefreshing={alertsQuery.isFetching}
    >
      <div className="flex flex-col gap-5">
        <PageHeader
          description={`Sao lưu / khôi phục thất bại, CSDL lâu chưa sao lưu, kho sắp đầy. ${unread > 0 ? `${unread} chưa đọc.` : "Đã đọc hết."}`}
          actions={
            unread > 0 && (
              <Button
                icon="done_all"
                loading={markAll.isPending}
                onClick={() => markAll.mutate(undefined, { onError: (err) => toast.error(errorMessage(err, "Thao tác thất bại")) })}
              >
                Đánh dấu đã đọc tất cả
              </Button>
            )
          }
        />

        {!statsQuery.isError && (
          <StatStrip
            items={
              stats && [
                { label: "Chưa đọc", icon: "mark_email_unread", tone: stats.unread > 0 ? "primary" : "neutral", value: stats.unread },
                { label: "Lỗi", icon: "error", tone: stats.error > 0 ? "error" : "neutral", value: stats.error },
                { label: "Cảnh báo", icon: "warning", tone: stats.warning > 0 ? "warning" : "neutral", value: stats.warning },
                { label: "7 ngày qua", icon: "history", tone: "tertiary", value: stats.last7Days, hint: `/ ${stats.total}` },
              ]
            }
          />
        )}

        <Tabs<Filter>
          tabs={[
            { key: "all", label: "Tất cả" },
            { key: "unread", label: "Chưa đọc", count: unread || undefined },
            { key: "error", label: "Lỗi", icon: "error" },
            { key: "warning", label: "Cảnh báo", icon: "warning" },
            { key: "info", label: "Thông tin", icon: "info" },
          ]}
          active={filter}
          onChange={(f) => {
            setFilter(f);
            setPage(1);
          }}
        />

        <div className="bg-surface-container-low border border-outline-variant rounded-lg shadow-card overflow-hidden">
          {alertsQuery.isPending ? (
            <SkeletonRows rows={6} />
          ) : alertsQuery.isError && !data ? (
            <ErrorState message={errorMessage(alertsQuery.error)} onRetry={() => alertsQuery.refetch()} />
          ) : !data || data.alerts.length === 0 ? (
            <EmptyState icon="notifications_off" title={filter === "unread" ? "Không có cảnh báo chưa đọc" : "Không có cảnh báo"} description="Mọi thứ đang ổn." />
          ) : (
            <>
              <ul className="divide-y divide-outline-variant">
                {data.alerts.map((a) => {
                  const sev = SEVERITY_META[a.severity] ?? { icon: "notifications", className: "text-outline", label: "" };
                  const to = relatedLink(a);
                  return (
                    <li key={a.id} className={cn("group flex items-start gap-3 px-4 py-3.5", !a.isRead && "bg-surface-container/60")}>
                      <Icon name={sev.icon} size={20} filled className={cn("mt-0.5", sev.className)} />
                      <button type="button" onClick={() => open(a)} className="flex-1 min-w-0 text-left" disabled={!to && a.isRead}>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className={cn("text-body-md truncate", a.isRead ? "text-on-surface-variant" : "text-on-surface font-medium")}>{a.title}</p>
                          {!a.isRead && <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-label="Chưa đọc" />}
                        </div>
                        <p className="text-body-sm text-on-surface-variant break-words">{a.message}</p>
                        <p className="text-body-sm text-outline mt-1 flex items-center gap-2" title={formatTimestamp(a.createdAt)}>
                          {formatRelativeTime(a.createdAt)}
                          {to && (
                            <span className="inline-flex items-center gap-0.5 text-primary">
                              Xem chi tiết <Icon name="arrow_forward" size={14} />
                            </span>
                          )}
                        </p>
                      </button>
                      <div className="flex items-center opacity-60 group-hover:opacity-100">
                        {!a.isRead && <IconButton icon="done" label="Đánh dấu đã đọc" size="sm" onClick={() => markAsRead.mutate(a.id)} />}
                        <IconButton icon="close" label="Ẩn cảnh báo" size="sm" onClick={() => dismiss.mutate(a.id)} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              {data.totalPages > 1 && (
                <div className="border-t border-outline-variant">
                  <Pagination page={page} totalPages={data.totalPages} total={data.total} pageSize={PAGE_SIZE} onPageChange={setPage} />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
