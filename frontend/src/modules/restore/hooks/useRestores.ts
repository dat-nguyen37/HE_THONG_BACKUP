import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  restoresApi,
  Restore,
  RestoreProgress,
  RestoreLog,
  PaginatedRestores,
} from "../../../services/restoresApi";
import { backupsApi, Backup } from "../../../services/backupsApi";
import { connectionsApi, Connection } from "../../../services/connectionsApi";

// ─── Queries ────────────────────────────────────────────────────────────────

export function useRestores(page = 1, limit = 10) {
  return useQuery<PaginatedRestores>({
    queryKey: ["restores", page, limit],
    queryFn: () => restoresApi.getAll(page, limit),
  });
}

const RESTORE_RUNNING = ["pending", "downloading", "creating_safety_snapshot", "restoring"];

export function useRestore(id: string) {
  return useQuery<Restore>({
    queryKey: ["restores", id],
    queryFn: () => restoresApi.getById(id),
    enabled: !!id,
    // Tự cập nhật trạng thái khi đang chạy; dừng khi kết thúc (trước đây kẹt "đang chạy" mãi)
    refetchInterval: (query) =>
      query.state.status !== "error" && query.state.data && RESTORE_RUNNING.includes(query.state.data.status)
        ? 3000
        : false,
  });
}

export function useRestoreProgress(id: string, enabled = false) {
  return useQuery<RestoreProgress | null>({
    queryKey: ["restores", id, "progress"],
    queryFn: () => restoresApi.getProgress(id),
    enabled,
    refetchInterval: (query) => {
      if (query.state.status === "error") return false;
      const status = query.state.data?.status;
      if (status && RESTORE_RUNNING.includes(status)) {
        return 2000;
      }
      return false;
    },
  });
}

export function useRestoreLogs(id: string) {
  const queryClient = useQueryClient();
  return useQuery<RestoreLog[]>({
    queryKey: ["restores", id, "logs"],
    queryFn: () => restoresApi.getLogs(id),
    enabled: !!id,
    refetchInterval: () => {
      const restore = queryClient.getQueryData<Restore>(["restores", id]);
      if (restore && RESTORE_RUNNING.includes(restore.status)) {
        return 2000;
      }
      return false;
    },
  });
}

export function useCompletedBackups() {
  return useQuery<Backup[]>({
    queryKey: ["backups", "completed"],
    queryFn: async () => {
      const res = await backupsApi.getAll({ page: 1, limit: 100, status: "completed" });
      return res.items;
    },
  });
}

export function useConnections() {
  return useQuery<Connection[]>({
    queryKey: ["connections"],
    queryFn: connectionsApi.getAll,
  });
}

// ─── Mutations ──────────────────────────────────────────────────────────────

export function useCreateRestore() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      backupId: string;
      targetConnectionId: string;
      targetDatabaseName: string;
      confirmDatabaseName: string;
    }) => restoresApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restores"] });
    },
  });
}

export function useCancelRestore() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => restoresApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restores"] });
    },
  });
}
