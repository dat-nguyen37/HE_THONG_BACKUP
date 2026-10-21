import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { alertsApi, AlertStats, PaginatedAlerts } from "../../../services/alertsApi";

export interface AlertParams {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  severity?: string;
}

export function useAlerts(params: AlertParams, options?: { enabled?: boolean }) {
  return useQuery<PaginatedAlerts>({
    queryKey: ["alerts", params],
    queryFn: () => alertsApi.getAll(params),
    enabled: options?.enabled ?? true,
    placeholderData: (prev) => prev,
  });
}

export function useAlertStats() {
  return useQuery<AlertStats>({
    queryKey: ["alerts", "stats"],
    queryFn: alertsApi.getStats,
    refetchInterval: 30000,
  });
}

export function useUnreadCount() {
  return useQuery<number>({
    queryKey: ["alerts", "unread-count"],
    queryFn: alertsApi.getUnreadCount,
    refetchInterval: 30000,
  });
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => alertsApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
  });
}

export function useMarkAllAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => alertsApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
  });
}

export function useDismissAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => alertsApi.dismiss(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
  });
}
