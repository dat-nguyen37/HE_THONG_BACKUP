import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { restoresApi, Restore, RestoreProgress, RestoreLog, PaginatedRestores, RestoreStats } from "../../../services/restoresApi";
import { backupsApi, PaginatedBackups } from "../../../services/backupsApi";
import { connectionsApi, Connection } from "../../../services/connectionsApi";
import { isInProgress } from "../../../shared/constants/status";

// ─── Queries ────────────────────────────────────────────────────────────────

export function useRestores(page = 1, limit = 10) {
  return useQuery<PaginatedRestores>({
    queryKey: ["restores", "list", page, limit],
    queryFn: () => restoresApi.getAll(page, limit),
    placeholderData: (prev) => prev,
    refetchInterval: (query) => (query.state.data?.items.some((r) => isInProgress(r.status)) ? 3000 : false),
  });
}

export function useRestoreStats() {
  return useQuery<RestoreStats>({
    queryKey: ["restores", "stats"],
    queryFn: restoresApi.getStats,
    refetchInterval: (query) => ((query.state.data?.running ?? 0) > 0 ? 3000 : false),
  });
}

export function useRestore(id: string) {
  return useQuery<Restore>({
    queryKey: ["restores", id],
    queryFn: () => restoresApi.getById(id),
    enabled: !!id,
    refetchInterval: (query) => (query.state.status !== "error" && isInProgress(query.state.data?.status) ? 3000 : false),
  });
}

export function useRestoreProgress(id: string, enabled = false) {
  return useQuery<RestoreProgress | null>({
    queryKey: ["restores", id, "progress"],
    queryFn: () => restoresApi.getProgress(id),
    enabled,
    refetchInterval: (query) => (query.state.status !== "error" && isInProgress(query.state.data?.status) ? 2000 : false),
  });
}

export function useRestoreLogs(id: string, running: boolean) {
  return useQuery<RestoreLog[]>({
    queryKey: ["restores", id, "logs"],
    queryFn: () => restoresApi.getLogs(id),
    enabled: !!id,
    refetchInterval: running ? 2000 : false,
  });
}

/** Bản sao lưu hoàn thành, tìm theo tên CSDL / tên file ở server */
export function useRestorableBackups(search: string) {
  return useQuery<PaginatedBackups>({
    queryKey: ["backups", "list", { status: "completed", search, limit: 20 }],
    queryFn: () => backupsApi.getAll({ page: 1, limit: 20, status: "completed", search: search || undefined }),
    placeholderData: (prev) => prev,
  });
}

export function useBackupById(id: string | null) {
  return useQuery({
    queryKey: ["backups", id],
    queryFn: () => backupsApi.getById(id!),
    enabled: !!id,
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
    mutationFn: (data: { backupId: string; targetConnectionId: string; targetDatabaseName: string; confirmDatabaseName: string }) =>
      restoresApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["restores"] }),
  });
}

export function useCancelRestore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => restoresApi.cancel(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["restores"] }),
  });
}
