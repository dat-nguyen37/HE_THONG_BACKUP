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

export function useRestore(id: string) {
  return useQuery<Restore>({
    queryKey: ["restores", id],
    queryFn: () => restoresApi.getById(id),
    enabled: !!id,
  });
}

export function useRestoreProgress(id: string, enabled = false) {
  return useQuery<RestoreProgress | null>({
    queryKey: ["restores", id, "progress"],
    queryFn: () => restoresApi.getProgress(id),
    enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && ["pending", "downloading", "creating_safety_snapshot", "restoring"].includes(status)) {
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
      if (restore && ["pending", "downloading", "creating_safety_snapshot", "restoring"].includes(restore.status)) {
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
      const all = await backupsApi.getAll(1, 100);
      return all.filter((b) => b.status === "completed");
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
