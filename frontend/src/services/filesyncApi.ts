/**
 * FileSync API Service
 * Matches backend filesync routes
 */

import { API_BASE, request, getAccessToken } from './api'

// ─── Types ──────────────────────────────────────────────────────────────────

export type CloudSourceType = 'sftp' | 'ftp' | 's3' | 'gdrive'
export type GDriveAuthType = 'service_account' | 'oauth'
export type ConflictStrategy = 'overwrite' | 'skip' | 'rename' | 'overwrite_changed'
export type JobStatus = 'running' | 'completed' | 'failed' | 'partial'
export type FileStatus = 'pending' | 'running' | 'transferring' | 'completed' | 'failed'

export interface CloudSource {
  id: string
  name: string
  type: CloudSourceType
  host: string | null
  port: number | null
  username: string | null
  bucket: string | null
  region: string | null
  endpoint: string | null
  gdrive_auth_type: GDriveAuthType | null
  /** Email service account hoặc tài khoản Google đã kết nối */
  gdrive_account_email: string | null
  gdrive_drive_id: string | null
  gdrive_root_folder_id: string | null
  /** FTPS: null = FTP thường */
  ftp_tls_mode: 'explicit' | 'implicit' | null
  ftp_allow_self_signed: boolean
  status: string
  last_tested_at: string | null
  last_test_status: string | null
  is_active: boolean
  last_synced_at: string | null
  created_by: string
  created_at: string
}

/** Trường nhập (secret không bao giờ được trả về từ API) */
export interface CloudSourceInput extends Partial<Omit<CloudSource, 'gdrive_account_email' | 'ftp_tls_mode'>> {
  ftp_tls_mode?: 'none' | 'explicit' | 'implicit'
  password?: string
  private_key?: string
  access_key?: string
  secret_key?: string
  service_account_json?: string
  google_connect_token?: string
}

export interface GoogleConnectStatus {
  status: 'pending' | 'done' | 'error'
  email?: string
  connectToken?: string
  message?: string
}

export interface Job {
  id: string
  job_id?: string
  job_name?: string
  source_name?: string
  source_path?: string
  dest_name?: string
  dest_path?: string
  file_types?: string[]
  schedule_id: string | null
  destination_id: string
  status: JobStatus
  started_at: string
  completed_at: string | null
  duration?: number
  total_files: number
  success_files: number
  failed_files: number
  total_bytes?: number
  transferred_bytes?: number
  logs: string[]
  errors?: string[]
  created_by: string | null
  created_at: string
}

// New Job Config (sync config - replaces destinations + rules)
export interface JobConfig {
  id: string
  name: string
  source_id: string
  source_path: string
  dest_id: string
  dest_path: string
  file_types: string[]
  delete_after_sync: boolean
  create_dest_dir: boolean
  conflict_strategy: ConflictStrategy
  is_active: boolean
  is_running?: boolean
  active_run_id?: string | null
  last_run_id?: string | null
  last_run_at: string | null
  last_status: string | null
  last_logs: string[]
  created_by: string
  created_at: string
}

export interface CreateJobConfigDTO {
  name: string
  source_id: string
  source_path?: string
  dest_id: string
  dest_path?: string
  file_types?: string[]
  delete_after_sync?: boolean
  create_dest_dir?: boolean
  conflict_strategy?: ConflictStrategy
}

export interface UpdateJobConfigDTO {
  name?: string
  source_path?: string
  dest_path?: string
  file_types?: string[]
  delete_after_sync?: boolean
  create_dest_dir?: boolean
  conflict_strategy?: ConflictStrategy
  is_active?: boolean
}

export interface JobFile {
  id: string
  job_id: string
  source_id: string
  file_name: string
  file_size: number
  source_path: string
  dest_path: string
  status: FileStatus
  transferred_bytes?: number
  error_message: string | null
  retry_count: number
  started_at: string | null
  completed_at: string | null
}

export interface TestConnectionResult {
  success: boolean
  latency_ms: number
  message: string
  details?: Record<string, any>
}

export interface SyncResult {
  jobId: string
  status: JobStatus
  totalFiles: number
  successFiles: number
  failedFiles: number
  errors: string[]
  logs: string[]
  duration: number
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    total_pages: number
  }
}

// ─── API Calls ──────────────────────────────────────────────────────────────

export const filesyncApi = {
  // ─── Cloud Sources ────────────────────────────────────────────────────────

  /** GET /api/filesync/sources */
  getSources: async () => {
    const res = await request<{ success: boolean; data: CloudSource[] }>('/filesync/sources', { method: 'GET' })
    return res.data
  },

  /** GET /api/filesync/sources/:id */
  getSource: async (id: string) => {
    const res = await request<{ success: boolean; data: CloudSource }>(`/filesync/sources/${id}`, { method: 'GET' })
    return res.data
  },

  /** POST /api/filesync/sources */
  createSource: async (data: CloudSourceInput) => {
    const res = await request<{ success: boolean; data: CloudSource }>('/filesync/sources', { method: 'POST', body: data })
    return res.data
  },

  /** PUT /api/filesync/sources/:id */
  updateSource: async (id: string, data: CloudSourceInput) => {
    const res = await request<{ success: boolean; data: CloudSource }>(`/filesync/sources/${id}`, { method: 'PUT', body: data })
    return res.data
  },

  /** DELETE /api/filesync/sources/:id */
  deleteSource: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/filesync/sources/${id}`, { method: 'DELETE' })
    return res.data
  },

  // ─── Google Drive (OAuth) ─────────────────────────────────────────────────

  /** GET /api/filesync/google/config — máy chủ đã cấu hình OAuth chưa */
  getGoogleConfig: async () => {
    const res = await request<{ success: boolean; data: { oauthConfigured: boolean; redirectUri: string | null } }>('/filesync/google/config', { method: 'GET' })
    return res.data
  },

  /** POST /api/filesync/google/auth-url — URL đăng nhập Google + nonce để hỏi trạng thái */
  getGoogleAuthUrl: async () => {
    const res = await request<{ success: boolean; data: { url: string; nonce: string } }>('/filesync/google/auth-url', { method: 'POST' })
    return res.data
  },

  /** GET /api/filesync/google/status/:nonce */
  getGoogleStatus: async (nonce: string) => {
    const res = await request<{ success: boolean; data: GoogleConnectStatus }>(`/filesync/google/status/${encodeURIComponent(nonce)}`, { method: 'GET' })
    return res.data
  },

  /** POST /api/filesync/sources/test */
  testSourceConnection: async (data: any) => {
    const res = await request<{ success: boolean; data: TestConnectionResult }>('/filesync/sources/test', { method: 'POST', body: data })
    return res.data
  },

  // ─── Jobs ─────────────────────────────────────────────────────────────────

  /** GET /api/filesync/runs */
  getRuns: async (page: number = 1, limit: number = 20) => {
    const res = await request<{ success: boolean; data: PaginatedResponse<Job> }>(`/filesync/runs?page=${page}&limit=${limit}`, { method: 'GET' })
    return res.data
  },

  /** GET /api/filesync/runs/:id */
  getRun: async (id: string) => {
    const res = await request<{ success: boolean; data: Job & { files: JobFile[] } }>(`/filesync/runs/${id}`, { method: 'GET' })
    return res.data
  },

  /** Stream tiến trình thời gian thực qua SSE */
  streamRun: (
    id: string,
    onData: (run: Job & { files: JobFile[] }) => void,
    onError: (err: any) => void,
  ): (() => void) => {
    const token = getAccessToken() || '';
    const eventSource = new EventSource(`${API_BASE}/filesync/runs/${id}/stream?token=${encodeURIComponent(token)}`);
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.error) {
          onError(new Error(data.error));
        } else {
          onData(data);
          if (data.status !== 'running') {
            eventSource.close();
          }
        }
      } catch (e) {
        // ignore parse error
      }
    };
    eventSource.onerror = (err) => {
      onError(err);
      eventSource.close();
    };
    return () => {
      eventSource.close();
    };
  },

  // ─── Job Configs (Sync Configs) ────────────────────────────────────────

  /** POST /api/filesync/jobs/:id/sync — chạy đồng bộ ngay */
  runJob: async (id: string) => {
    const res = await request<{
      success: boolean;
      data: { message: string; jobId: string; runId?: string; status: string };
    }>(`/filesync/jobs/${id}/sync`, { method: 'POST' });
    return res.data;
  },


  /** GET /api/filesync/jobs */
  getJobConfigs: async () => {
    const res = await request<{ success: boolean; data: JobConfig[] }>('/filesync/jobs', { method: 'GET' })
    return res.data
  },

  /** GET /api/filesync/jobs/:id */
  getJobConfig: async (id: string) => {
    const res = await request<{ success: boolean; data: JobConfig }>(`/filesync/jobs/${id}`, { method: 'GET' })
    return res.data
  },

  /** POST /api/filesync/jobs */
  createJobConfig: async (data: CreateJobConfigDTO) => {
    const res = await request<{ success: boolean; data: JobConfig }>('/filesync/jobs', { method: 'POST', body: data })
    return res.data
  },

  /** PUT /api/filesync/jobs/:id */
  updateJobConfig: async (id: string, data: UpdateJobConfigDTO) => {
    const res = await request<{ success: boolean; data: JobConfig }>(`/filesync/jobs/${id}`, { method: 'PUT', body: data })
    return res.data
  },

  /** DELETE /api/filesync/jobs/:id */
  deleteJobConfig: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/filesync/jobs/${id}`, { method: 'DELETE' })
    return res.data
  },

  /** PATCH /api/filesync/jobs/:id/toggle */
  toggleJobConfig: async (id: string) => {
    const res = await request<{ success: boolean; data: JobConfig }>(`/filesync/jobs/${id}/toggle`, { method: 'PATCH' })
    return res.data
  },
}
