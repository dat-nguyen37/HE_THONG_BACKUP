import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  filesApi,
  StorageStats,
  FileDetail,
  PaginatedDirectories,
  PaginatedFiles,
} from "../../../services/filesApi";
import { connectionsApi, Connection } from "../../../services/connectionsApi";
import { retentionApi, PaginatedRetentions } from "../../../services/retentionApi";

// ─── Queries ────────────────────────────────────────────────────────────────

export function useStorageStats() {
  return useQuery<StorageStats>({
    queryKey: ["files", "stats"],
    queryFn: filesApi.getStats,
  });
}

export function useDirectories(page = 1, limit = 10) {
  return useQuery<PaginatedDirectories>({
    queryKey: ["files", "directories", page, limit],
    queryFn: () => filesApi.getDirectories(page, limit),
  });
}

export function useConnectionFiles(
  connectionId: string,
  page = 1,
  limit = 10,
  enabled = false
) {
  return useQuery<PaginatedFiles>({
    queryKey: ["files", "by-connection", connectionId, page, limit],
    queryFn: () => filesApi.getFilesByConnection(connectionId, page, limit),
    enabled,
  });
}

export function useFileDetail(id: string) {
  return useQuery<FileDetail>({
    queryKey: ["files", id],
    queryFn: () => filesApi.getById(id),
    enabled: !!id,
  });
}

export function useConnections() {
  return useQuery<Connection[]>({
    queryKey: ["connections"],
    queryFn: connectionsApi.getAll,
  });
}

export function useRetentions(page = 1, limit = 10) {
  return useQuery<PaginatedRetentions>({
    queryKey: ["retentions", page, limit],
    queryFn: () => retentionApi.getAll(page, limit),
    placeholderData: keepPreviousData,
  });
}

// ─── Mutations ──────────────────────────────────────────────────────────────

export function useDeleteFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => filesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
    },
  });
}

export function useDeleteFilesByConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (connectionId: string) =>
      filesApi.deleteByConnection(connectionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
    },
  });
}

export function useDownloadFile() {
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await filesApi.getDownloadUrl(id);
      // window.open sau await mất "user gesture" → trình duyệt chặn popup.
      // Bấm link ẩn (cùng tab, không target) không bị chặn; file backup được tải về, trang không đổi.
      const link = document.createElement("a");
      link.href = res.url;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
    },
  });
}

export function useCreateRetention() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      connectionId: string;
      name: string;
      retentionDays: number;
      fileTypes: string[];
    }) => retentionApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["retentions"] });
    },
  });
}

export function useUpdateRetention() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: { name: string; retentionDays: number; fileTypes: string[] };
    }) => retentionApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["retentions"] });
    },
  });
}

export function useToggleRetention() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => retentionApi.toggle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["retentions"] });
    },
  });
}

export function useDeleteRetention() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => retentionApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["retentions"] });
    },
  });
}
