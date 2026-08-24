import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  sshApi,
  SshServer,
  CreateSshServerDTO,
  DockerContainer,
  SystemInfo,
  DiskUsage,
} from "../../../services/sshApi";

// ─── Queries ────────────────────────────────────────────────────────────────

export function useServers() {
  return useQuery<SshServer[]>({
    queryKey: ["ssh-servers"],
    queryFn: sshApi.getServers,
  });
}

export function useServer(id: string) {
  return useQuery<SshServer>({
    queryKey: ["ssh-servers", id],
    queryFn: () => sshApi.getServer(id),
    enabled: !!id,
  });
}

export function useContainers(serverId: string, enabled = false) {
  return useQuery<DockerContainer[]>({
    queryKey: ["ssh-servers", serverId, "containers"],
    queryFn: () => sshApi.listContainers(serverId),
    enabled,
  });
}

export function useSystemInfo(serverId: string, enabled = false) {
  return useQuery<SystemInfo>({
    queryKey: ["ssh-servers", serverId, "system-info"],
    queryFn: () => sshApi.getSystemInfo(serverId),
    enabled,
  });
}

export function useDiskUsage(serverId: string, enabled = false) {
  return useQuery<DiskUsage[]>({
    queryKey: ["ssh-servers", serverId, "disk"],
    queryFn: () => sshApi.getDiskUsage(serverId),
    enabled,
  });
}

// ─── Mutations ──────────────────────────────────────────────────────────────

export function useCreateServer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateSshServerDTO) => sshApi.createServer(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ssh-servers"] });
    },
  });
}

export function useDeleteServer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => sshApi.deleteServer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ssh-servers"] });
    },
  });
}

export function useConnectServer() {
  return useMutation({
    mutationFn: (id: string) => sshApi.connect(id),
  });
}

export function useContainerAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      serverId,
      containerId,
      action,
    }: {
      serverId: string;
      containerId: string;
      action: "start" | "stop" | "restart";
    }) => {
      if (action === "start") return sshApi.startContainer(serverId, containerId);
      if (action === "stop") return sshApi.stopContainer(serverId, containerId);
      return sshApi.restartContainer(serverId, containerId);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["ssh-servers", variables.serverId, "containers"],
      });
    },
  });
}

export function useTestConnection() {
  return useMutation({
    mutationFn: (data: CreateSshServerDTO) => sshApi.testConnection(data),
  });
}
