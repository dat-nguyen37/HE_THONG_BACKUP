import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { connectionsApi, Connection, ConnectionHealth, CreateConnectionDTO, UpdateConnectionDTO } from "../../../services/connectionsApi";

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

export function useConnectionHealth() {
  return useQuery<ConnectionHealth>({
    queryKey: ["connections", "health"],
    queryFn: connectionsApi.getHealth,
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
    },
  });
}

export function useTestConnection() {
  return useMutation({
    mutationFn: (data: CreateConnectionDTO) => connectionsApi.testNew(data),
  });
}
