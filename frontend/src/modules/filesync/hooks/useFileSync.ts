import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  filesyncApi,
  CloudSource,
  JobConfig,
  CreateJobConfigDTO,
  UpdateJobConfigDTO,
  Job,
  JobFile,
  PaginatedResponse,
} from "../../../services/filesyncApi";
import { isInProgress } from "../../../shared/constants/status";

// ─── Kho lưu trữ đích (SFTP / FTP / S3 / Google Drive) ─────────────────────────────────────

export function useSources() {
  return useQuery<CloudSource[]>({
    queryKey: ["filesync", "sources"],
    queryFn: filesyncApi.getSources,
  });
}

/** Máy chủ đã cấu hình đăng nhập Google (OAuth) chưa */
export function useGoogleConfig(enabled: boolean) {
  return useQuery({
    queryKey: ["filesync", "google-config"],
    queryFn: filesyncApi.getGoogleConfig,
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateSource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => filesyncApi.createSource(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["filesync", "sources"] }),
  });
}

export function useUpdateSource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => filesyncApi.updateSource(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["filesync", "sources"] }),
  });
}

export function useDeleteSource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => filesyncApi.deleteSource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "sources"] });
      queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] });
      queryClient.invalidateQueries({ queryKey: ["filesync", "runs"] });
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
    },
  });
}

/** Kiểm tra kết nối; có source_id → backend cập nhật trạng thái của kho đã lưu */
export function useTestSource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => filesyncApi.testSourceConnection(data),
    onSettled: (_res, _err, data) => {
      if (data?.source_id) queryClient.invalidateQueries({ queryKey: ["filesync", "sources"] });
    },
  });
}

// ─── Công việc đồng bộ ──────────────────────────────────────────────────────

export function useJobConfigs() {
  return useQuery<JobConfig[]>({
    queryKey: ["filesync", "job-configs"],
    queryFn: filesyncApi.getJobConfigs,
    refetchInterval: (query) =>
      query.state.data?.some((j) => j.is_running || j.last_status === "running") ? 3000 : false,
  });
}

export function useCreateJobConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateJobConfigDTO) => filesyncApi.createJobConfig(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] }),
  });
}

export function useUpdateJobConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateJobConfigDTO }) => filesyncApi.updateJobConfig(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] }),
  });
}

export function useDeleteJobConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => filesyncApi.deleteJobConfig(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] });
      queryClient.invalidateQueries({ queryKey: ["filesync", "runs"] });
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
    },
  });
}

export function useToggleJobConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => filesyncApi.toggleJobConfig(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] }),
  });
}

/** Chạy đồng bộ ngay (request chờ tới khi chạy xong và trả kết quả) */
export function useRunSyncJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => filesyncApi.runJob(jobId),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] });
      queryClient.invalidateQueries({ queryKey: ["filesync", "runs"] });
    },
  });
}

// ─── Lịch sử chạy ───────────────────────────────────────────────────────────

export function useSyncRuns(page = 1, limit = 20) {
  return useQuery<PaginatedResponse<Job>>({
    queryKey: ["filesync", "runs", page, limit],
    queryFn: () => filesyncApi.getRuns(page, limit),
    placeholderData: (prev) => prev,
    // Còn lần chạy đang chạy → tự cập nhật
    refetchInterval: (query) => (query.state.data?.data?.some((r) => isInProgress(r.status)) ? 3000 : false),
  });
}

export function useSyncRun(id: string | null, options?: { enabled?: boolean; enablePolling?: boolean }) {
  const enabled = options?.enabled ?? !!id;
  const enablePolling = options?.enablePolling ?? false;
  return useQuery<Job & { files: JobFile[] }>({
    queryKey: ["filesync", "runs", "detail", id],
    queryFn: () => filesyncApi.getRun(id!),
    enabled: !!id && enabled,
    refetchInterval: (query) =>
      enablePolling && isInProgress(query.state.data?.status) ? 3000 : false,
  });
}
