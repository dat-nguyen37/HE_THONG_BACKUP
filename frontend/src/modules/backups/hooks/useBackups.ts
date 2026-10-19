import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { backupsApi, Backup, BackupProgress } from "../../../services/backupsApi";
import { schedulesApi, PaginatedSchedules } from "../../../services/schedulesApi";
import { connectionsApi, Connection } from "../../../services/connectionsApi";

// ─── Queries ────────────────────────────────────────────────────────────────

export function useBackups(page = 1, limit = 10) {
  return useQuery<Backup[]>({
    queryKey: ["backups", page, limit],
    queryFn: () => backupsApi.getAll(page, limit),
  });
}

export function useBackup(id: string) {
  return useQuery<Backup>({
    queryKey: ["backups", id],
    queryFn: () => backupsApi.getById(id),
    enabled: !!id,
    // Poll khi backup đang running để đảm bảo luôn sync với DB
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && ["pending", "dumping", "compressing", "uploading"].includes(status)) {
        return 3000; // poll mỗi 3s khi đang running
      }
      return false;
    },
  });
}

export function useBackupProgress(id: string, enabled = false, onProgressNull?: () => void) {
  return useQuery<BackupProgress | null>({
    queryKey: ["backups", id, "progress"],
    queryFn: async () => {
      const data = await backupsApi.getProgress(id);
      // Nếu backend trả null → backup đã done/failed, notify để refetch backup status
      if (data === null) {
        onProgressNull?.();
      }
      return data;
    },
    enabled,
    refetchInterval: (query) => {
      // Request lỗi (mạng, 5xx) → dừng poll thay vì gọi mãi mỗi 2s
      if (query.state.status === "error") return false;
      const data = query.state.data;
      // Nếu data là undefined → chưa fetch lần nào, tiếp tục poll
      if (data === undefined) return 2000;
      // Nếu data là null → backend đã xóa khỏi activeBackups (done/fail)
      // Dừng poll, onProgressNull đã được gọi để trigger refetch backup
      if (data === null) return false;
      // Nếu có data, poll khi đang running
      if (["pending", "dumping", "compressing", "uploading"].includes(data.status)) {
        return 2000;
      }
      return false;
    },
  });
}

export function useConnections() {
  return useQuery<Connection[]>({
    queryKey: ["connections"],
    queryFn: connectionsApi.getAll,
  });
}

export function useSchedules(page = 1, limit = 3) {
  return useQuery<PaginatedSchedules>({
    queryKey: ["schedules", page, limit],
    queryFn: () => schedulesApi.getAll(page, limit) as Promise<PaginatedSchedules>,
  });
}

// ─── Mutations ──────────────────────────────────────────────────────────────

export function useCreateBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (connectionId: string) => backupsApi.create(connectionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backups"] });
    },
  });
}

export function useCancelBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => backupsApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backups"] });
    },
  });
}

export function useCreateSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { connectionId?: string; filesyncJobId?: string; type?: 'db' | 'file'; name: string; cronExpression: string }) =>
      schedulesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
    },
  });
}

export function useToggleSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => schedulesApi.toggle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
    },
  });
}

export function useDeleteSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => schedulesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
    },
  });
}
