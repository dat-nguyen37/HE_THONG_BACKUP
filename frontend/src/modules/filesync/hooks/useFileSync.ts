import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  filesyncApi,
  CloudSource,
  Destination,
  SyncRule,
  Schedule,
  Job,
  JobFile,
  PaginatedResponse,
  JobConfig,
  CreateJobConfigDTO,
  UpdateJobConfigDTO,
} from "../../../services/filesyncApi";

// ─── Queries: Sources ───────────────────────────────────────────────────────

export function useSources() {
  return useQuery<CloudSource[]>({
    queryKey: ["filesync", "sources"],
    queryFn: filesyncApi.getSources,
  });
}

// ─── Queries: Destinations ──────────────────────────────────────────────────

export function useDestinations() {
  return useQuery<Destination[]>({
    queryKey: ["filesync", "destinations"],
    queryFn: filesyncApi.getDestinations,
  });
}

export function useLatestJobsPerDestination(destinations: Destination[]) {
  return useQuery<Record<string, Job>>({
    queryKey: ["filesync", "latest-jobs"],
    queryFn: async () => {
      const jobsMap: Record<string, Job> = {};
      for (const dest of destinations) {
        try {
          const result = await filesyncApi.getJobsByDestination(dest.id, 1, 1);
          if (result.data && result.data.length > 0) {
            jobsMap[dest.id] = result.data[0];
          }
        } catch {
          // Ignore errors for individual destinations
        }
      }
      return jobsMap;
    },
    enabled: destinations.length > 0,
  });
}

export function useRules(destinationId: string, enabled = false) {
  return useQuery<SyncRule[]>({
    queryKey: ["filesync", "destinations", destinationId, "rules"],
    queryFn: () => filesyncApi.getRules(destinationId),
    enabled,
  });
}

// ─── Queries: Schedules ─────────────────────────────────────────────────────

export function useSchedules() {
  return useQuery<Schedule[]>({
    queryKey: ["filesync", "schedules"],
    queryFn: filesyncApi.getSchedules,
  });
}

// ─── Queries: Jobs ──────────────────────────────────────────────────────────

export function useJobs(page = 1, limit = 20) {
  return useQuery<PaginatedResponse<Job>>({
    queryKey: ["filesync", "jobs", page, limit],
    queryFn: () => filesyncApi.getRuns(page, limit),
  });
}

export function useJob(id: string, enabled = true) {
  return useQuery<Job & { files?: JobFile[] }>({
    queryKey: ["filesync", "jobs", id],
    queryFn: () => filesyncApi.getRun(id),
    enabled: !!id && enabled,
  });
}

// ─── Mutations: Sources ─────────────────────────────────────────────────────

export function useCreateSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => filesyncApi.createSource(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "sources"] });
    },
  });
}

export function useUpdateSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      filesyncApi.updateSource(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "sources"] });
    },
  });
}

export function useDeleteSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => filesyncApi.deleteSource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "sources"] });
    },
  });
}

export function useTestSource() {
  return useMutation({
    mutationFn: (data: any) => filesyncApi.testSourceConnection(data),
  });
}

// ─── Mutations: Destinations ────────────────────────────────────────────────

export function useCreateDestination() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => filesyncApi.createDestination(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "destinations"] });
    },
  });
}

export function useUpdateDestination() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      filesyncApi.updateDestination(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "destinations"] });
    },
  });
}

export function useDeleteDestination() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => filesyncApi.deleteDestination(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "destinations"] });
    },
  });
}

export function useTestDestination() {
  return useMutation({
    mutationFn: (data: any) => filesyncApi.testDestinationConnection(data),
  });
}

export function useSyncDestination() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => filesyncApi.syncDestination(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "jobs"] });
    },
  });
}

// ─── Mutations: Rules ───────────────────────────────────────────────────────

export function useCreateRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      destinationId,
      data,
    }: {
      destinationId: string;
      data: any;
    }) => filesyncApi.createRule(destinationId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["filesync", "destinations", variables.destinationId, "rules"],
      });
    },
  });
}

export function useDeleteRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => filesyncApi.deleteRule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync"] });
    },
  });
}

// ─── Mutations: Schedules ───────────────────────────────────────────────────

export function useCreateSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => filesyncApi.createSchedule(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "schedules"] });
    },
  });
}

export function useDeleteSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => filesyncApi.deleteSchedule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "schedules"] });
    },
  });
}

export function useRunSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => filesyncApi.runSchedule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "jobs"] });
    },
  });
}

// ─── Queries: Job Configs ──────────────────────────────────────────────────

export function useJobConfigs() {
  return useQuery<JobConfig[]>({
    queryKey: ["filesync", "job-configs"],
    queryFn: filesyncApi.getJobConfigs,
  });
}

export function useJobConfig(id: string) {
  return useQuery<JobConfig>({
    queryKey: ["filesync", "job-configs", id],
    queryFn: () => filesyncApi.getJobConfig(id),
    enabled: !!id,
  });
}

// ─── Mutations: Job Configs ────────────────────────────────────────────────

export function useCreateJobConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateJobConfigDTO) => filesyncApi.createJobConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] });
    },
  });
}

export function useUpdateJobConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateJobConfigDTO }) =>
      filesyncApi.updateJobConfig(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] });
    },
  });
}

export function useDeleteJobConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => filesyncApi.deleteJobConfig(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] });
    },
  });
}

export function useToggleJobConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => filesyncApi.toggleJobConfig(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] });
    },
  });
}
