import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { backupsApi, Backup, BackupListParams, BackupProgress, PaginatedBackups } from "../../../services/backupsApi";
import { schedulesApi, Schedule } from "../../../services/schedulesApi";
import { connectionsApi, Connection } from "../../../services/connectionsApi";
import { isInProgress } from "../../../shared/constants/status";

// ─── Queries ────────────────────────────────────────────────────────────────

export function useBackups(params: BackupListParams) {
  return useQuery<PaginatedBackups>({
    queryKey: ["backups", "list", params],
    queryFn: () => backupsApi.getAll(params),
    placeholderData: (prev) => prev,
    // Có bản đang chạy trong trang → cập nhật mỗi 3s
    refetchInterval: (query) => (query.state.data?.items.some((b) => isInProgress(b.status)) ? 3000 : false),
  });
}

export function useBackup(id: string) {
  return useQuery<Backup>({
    queryKey: ["backups", id],
    queryFn: () => backupsApi.getById(id),
    enabled: !!id,
    refetchInterval: (query) => (isInProgress(query.state.data?.status) ? 3000 : false),
  });
}

export function useBackupProgress(id: string, enabled = false, onProgressNull?: () => void) {
  return useQuery<BackupProgress | null>({
    queryKey: ["backups", id, "progress"],
    queryFn: async () => {
      const data = await backupsApi.getProgress(id);
      // null → backend đã bỏ khỏi danh sách đang chạy (xong/lỗi) → lấy trạng thái thật từ DB
      if (data === null) onProgressNull?.();
      return data;
    },
    enabled,
    refetchInterval: (query) => {
      if (query.state.status === "error") return false;
      const data = query.state.data;
      if (data === undefined) return 2000;
      if (data === null) return false;
      return isInProgress(data.status) ? 2000 : false;
    },
  });
}

export function useConnections() {
  return useQuery<Connection[]>({
    queryKey: ["connections"],
    queryFn: connectionsApi.getAll,
  });
}

/** Toàn bộ lịch (số lượng nhỏ) — lọc & phân trang ở client để không lệch trang khi lọc theo loại */
export function useAllSchedules() {
  return useQuery<Schedule[]>({
    queryKey: ["schedules", "all"],
    queryFn: async () => {
      const res = await schedulesApi.getAll();
      return Array.isArray(res) ? res : res.items;
    },
    refetchInterval: (query) => (query.state.data?.some((s) => s.isRunning) ? 3000 : 10000),
  });
}

// ─── Mutations ──────────────────────────────────────────────────────────────

export function useCreateBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (connectionId: string) => backupsApi.create(connectionId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["backups"] }),
  });
}

export function useCancelBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => backupsApi.cancel(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["backups"] }),
  });
}

export function useCreateSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { connectionId?: string; filesyncJobId?: string; type?: "db" | "file"; name: string; cronExpression: string }) =>
      schedulesApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["schedules"] }),
  });
}

export function useToggleSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => schedulesApi.toggle(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["schedules"] }),
  });
}

export function useDeleteSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => schedulesApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["schedules"] }),
  });
}
