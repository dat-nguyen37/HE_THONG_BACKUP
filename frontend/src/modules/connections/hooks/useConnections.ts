import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { connectionsApi, Connection, CreateConnectionDTO, UpdateConnectionDTO } from "../../../services/connectionsApi";

export function useConnections() {
  return useQuery<Connection[]>({
    queryKey: ["connections"],
    queryFn: connectionsApi.getAll,
  });
}

export function useConnection(id: string) {
  return useQuery<Connection>({
    queryKey: ["connections", id],
    queryFn: () => connectionsApi.getById(id),
    enabled: !!id,
  });
}

export function useCreateConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateConnectionDTO) => connectionsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["connections"] });
    },
  });
}

export function useUpdateConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateConnectionDTO }) =>
      connectionsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["connections"] });
    },
  });
}

export function useDeleteConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => connectionsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["connections"] });
      queryClient.invalidateQueries({ queryKey: ["backups"] });
      queryClient.invalidateQueries({ queryKey: ["files"] });
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useTestConnection() {
  return useMutation({
    mutationFn: (data: CreateConnectionDTO) => connectionsApi.testNew(data),
  });
}

/** Kiểm tra kết nối đã lưu (cập nhật trạng thái + độ trễ trên server) */
export function useTestSavedConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => connectionsApi.test(id),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["connections"] });
    },
  });
}
