// ─── Cloud Source Types ─────────────────────────────────────────────────────

export type CloudSourceType = "sftp" | "ftp" | "s3" | "gdrive";

export interface CreateCloudSourceDTO {
  name: string;
  type: CloudSourceType;
  host?: string; // SFTP/FTP
  port?: number; // SFTP/FTP
  username?: string; // SFTP/FTP
  password?: string; // SFTP/FTP
  private_key?: string; // SFTP key auth
  bucket?: string; // S3
  region?: string; // S3
  endpoint?: string; // S3-compatible
  access_key?: string; // S3
  secret_key?: string; // S3
  gdrive_auth_type?: 'service_account' | 'oauth';
  service_account_json?: string; // Google Drive service account
  google_connect_token?: string; // Google Drive OAuth (từ /api/filesync/google)
  gdrive_drive_id?: string;
  gdrive_root_folder_id?: string;
  ftp_tls_mode?: 'none' | 'explicit' | 'implicit' | null;
  ftp_allow_self_signed?: boolean;
}

export interface UpdateCloudSourceDTO {
  name?: string;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  private_key?: string;
  bucket?: string;
  region?: string;
  endpoint?: string;
  access_key?: string;
  secret_key?: string;
  gdrive_auth_type?: 'service_account' | 'oauth';
  service_account_json?: string;
  google_connect_token?: string;
  gdrive_drive_id?: string;
  gdrive_root_folder_id?: string;
  ftp_tls_mode?: 'none' | 'explicit' | 'implicit' | null;
  ftp_allow_self_signed?: boolean;
  is_active?: boolean;
}

export interface CloudSourceResponse {
  id: string;
  name: string;
  type: CloudSourceType;
  host: string | null;
  port: number | null;
  username: string | null;
  bucket: string | null;
  region: string | null;
  endpoint: string | null;
  gdrive_auth_type: 'service_account' | 'oauth' | null;
  gdrive_account_email: string | null;
  gdrive_drive_id: string | null;
  gdrive_root_folder_id: string | null;
  ftp_tls_mode: 'explicit' | 'implicit' | null;
  ftp_allow_self_signed: boolean;
  status: string;
  last_tested_at: string | null;
  last_test_status: string | null;
  is_active: boolean;
  last_synced_at: string | null;
  created_by: string;
  created_at: string;
  // KHÔNG trả password/private_key/secret_key
}

export interface TestSourceConnectionDTO {
  type: CloudSourceType;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  private_key?: string;
  bucket?: string;
  region?: string;
  endpoint?: string;
  access_key?: string;
  secret_key?: string;
  base_path?: string;
  gdrive_auth_type?: 'service_account' | 'oauth';
  service_account_json?: string;
  google_connect_token?: string;
  gdrive_drive_id?: string;
  gdrive_root_folder_id?: string;
  ftp_tls_mode?: 'none' | 'explicit' | 'implicit' | null;
  ftp_allow_self_signed?: boolean;
}

export interface TestConnectionResult {
  success: boolean;
  latency_ms: number;
  message: string;
  details?: Record<string, any>;
}

// ─── Job Types ──────────────────────────────────────────────────────────────

export type JobStatus = "running" | "completed" | "failed" | "partial";
export type FileStatus = "pending" | "transferring" | "completed" | "failed";

export interface JobResponse {
  id: string;
  schedule_id: string | null;
  destination_id: string;
  status: JobStatus;
  started_at: string;
  completed_at: string | null;
  total_files: number;
  success_files: number;
  failed_files: number;
  logs: string[];
  created_by: string | null;
  created_at: string;
}

export interface JobFileResponse {
  id: string;
  job_id: string;
  source_id: string;
  file_name: string;
  file_size: number;
  source_path: string;
  dest_path: string;
  status: FileStatus;
  error_message: string | null;
  retry_count: number;
  started_at: string | null;
  completed_at: string | null;
}

export interface JobDetailResponse extends JobResponse {
  files: JobFileResponse[];
}

// ─── Pagination ─────────────────────────────────────────────────────────────

export interface PaginationQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}
