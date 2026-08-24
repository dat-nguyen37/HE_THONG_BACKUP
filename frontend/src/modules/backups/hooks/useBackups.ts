import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { backupsApi, Backup, BackupProgress } from "../../../services/backupsApi";
import { schedulesApi, Schedule, PaginatedSchedules } from "../../../services/schedulesApi";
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
  });
}

export function useBackupProgress(id: string, enabled = false) {
  return useQuery<BackupProgress | null>({
    queryKey: ["backups", id, "progress"],
    queryFn: () => backupsApi.getProgress(id),
    enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && ["pending", "dumping", "compressing", "uploading"].includes(status)) {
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
    mutationFn: (data: { connectionId: string; name: string; cronExpression: string }) =>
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
