import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  useAlerts,
  useMarkAsRead,
  useMarkAllAsRead,
  useDismissAlert,
} from "../hooks/useAlerts";
import AlertCard from "../components/AlertCard";
import LogsSkeleton from "../components/LogsSkeleton";

type FilterType = "all" | "unread" | "error" | "warning" | "info";

export default function LogsPage() {
  const [filter, setFilter] = useState<FilterType>("all");
  const [page, setPage] = useState(1);
  const limit = 10;

  const params: any = { page, limit };
  if (filter === "unread") params.unreadOnly = true;
  else if (["error", "warning", "info"].includes(filter)) {
    params.severity = filter;
  }

  const alertsQuery = useAlerts(params);
  const markAsReadMutation = useMarkAsRead();
  const markAllAsReadMutation = useMarkAllAsRead();
  const dismissMutation = useDismissAlert();

  function handleRefresh() {
    alertsQuery.refetch();
  }

  const alerts = alertsQuery.data?.alerts ?? [];
  const totalPages = alertsQuery.data?.totalPages ?? 1;
  const total = alertsQuery.data?.total ?? 0;
  const unreadCount = alerts.filter((a) => !a.isRead).length;

  return (
    <DashboardLayout title="Logs" onRefresh={handleRefresh} isRefreshing={alertsQuery.isFetching}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-on-surface-variant text-sm">
            {total} alerts • {unreadCount} unread
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={() => markAllAsReadMutation.mutate()}
            disabled={markAllAsReadMutation.isPending}
            className="px-4 py-2 text-primary hover:bg-primary/10 rounded-lg transition-colors text-sm"
          >
            {markAllAsReadMutation.isPending
              ? "Marking..."
              : "Mark all as read"}
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {(["all", "unread", "error", "warning", "info"] as FilterType[]).map(
          (f) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f === "unread" && unreadCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>
          )
        )}
      </div>

      {/* Alerts List */}
      {alertsQuery.isPending ? (
        <LogsSkeleton />
      ) : alerts.length === 0 ? (
        <div className="text-center py-20 bg-surface-container-low border border-outline-variant rounded-xl">
          <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">
            notifications_off
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">
            No alerts
          </h2>
          <p className="text-on-surface-variant">All clear! No alerts to display.</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {alerts.map((alert) => (
              <AlertCard
                key={alert.id}
                alert={alert}
                onMarkAsRead={(id) => markAsReadMutation.mutate(id)}
                onDismiss={(id) => dismissMutation.mutate(id)}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 p-4 bg-surface-container-low border border-outline-variant rounded-xl">
              <span className="text-on-surface-variant text-sm">
                Page {page} of {totalPages} ({total} alerts)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                >
                  ← Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
