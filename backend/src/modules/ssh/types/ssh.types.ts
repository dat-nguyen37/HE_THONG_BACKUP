/**
 * SSH Server Management Types
 */

// ─── Request DTOs ───────────────────────────────────────────────────────

export interface CreateSshServerDTO {
  name: string
  host: string
  port: number
  username: string
  auth_type: 'password' | 'key'
  password?: string
  private_key?: string
  passphrase?: string
}

export interface UpdateSshServerDTO {
  /** true: quên host key cũ, chấp nhận khoá mới ở lần kết nối kế tiếp (server cài lại) */
  reset_host_key?: boolean
  name?: string
  host?: string
  port?: number
  username?: string
  auth_type?: 'password' | 'key'
  password?: string
  private_key?: string
  passphrase?: string
}

export interface TestConnectionDTO {
  host: string
  port: number
  username: string
  auth_type: 'password' | 'key'
  password?: string
  private_key?: string
  passphrase?: string
  /** Vân tay host key đã lưu — có thì bắt buộc khớp */
  expected_host_key?: string | null
}

// ─── Response DTOs ──────────────────────────────────────────────────────

export interface SshServerResponse {
  id: string
  name: string
  host: string
  port: number
  username: string
  auth_type: 'password' | 'key'
  has_passphrase?: boolean
  status: 'connected' | 'disconnected' | 'error'
  last_connected_at: string | null
  host_key_fingerprint: string | null
  created_by: string
  created_at: string
}

export interface TestConnectionResult {
  success: boolean
  latencyMs: number
  message: string
  serverInfo?: {
    hostname: string
    os: string
    uptime: string
  }
}

// ─── Docker Types ───────────────────────────────────────────────────────

export interface DockerContainer {
  id: string
  name: string
  image: string
  status: string
  state: 'running' | 'exited' | 'created' | 'paused' | 'restarting'
  ports: string
  created: string
  size: string
}

export interface DockerContainerDetail extends DockerContainer {
  fullId: string
  cmd: string[]
  env: string[]
  mounts: DockerMount[]
  network_mode: string
  restart_count: number
  pid: string
  ip_address: string
  gateway: string
}

export interface DockerMount {
  type: 'bind' | 'volume' | 'tmpfs'
  source: string
  destination: string
  mode: string
  rw: boolean
}

// ─── System Info Types ──────────────────────────────────────────────────

export interface DiskUsage {
  filesystem: string
  type: string
  size: string
  used: string
  available: string
  usePercent: string
  mounted: string
}

export interface SystemInfo {
  hostname: string
  os: string
  uptime: string
  memory: { total: string; used: string }
  cpuCount: number
}

// ─── Filesystem Types ───────────────────────────────────────────────────

export interface DirectoryEntry {
  name: string
  type: 'file' | 'directory' | 'link'
  permissions: string
  owner: string
  group: string
  size: number
  modified: string
}

export interface CreateDirectoryDTO {
  path: string
  permissions?: string
}

export interface SetPermissionsDTO {
  path: string
  permissions: string
  recursive?: boolean
}
