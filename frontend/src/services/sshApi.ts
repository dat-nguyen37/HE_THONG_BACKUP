/**
 * SSH Server Management API Service
 */

import { request, API_BASE, getAccessToken } from './api'

// ─── Types ──────────────────────────────────────────────────────────────

export interface SshServer {
  id: string
  name: string
  host: string
  port: number
  username: string
  auth_type: 'password' | 'key'
  has_passphrase?: boolean
  status: 'connected' | 'disconnected' | 'error'
  last_connected_at: string | null
  created_by: string
  created_at: string
}

export interface CreateSshServerDTO {
  name: string
  host: string
  port?: number
  username: string
  auth_type: 'password' | 'key'
  password?: string
  private_key?: string
  passphrase?: string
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
  mounts: { type: string; source: string; destination: string; mode: string; rw: boolean }[]
  network_mode: string
  restart_count: number
  pid: string
  ip_address: string
  gateway: string
}

export interface DirectoryEntry {
  name: string
  type: 'file' | 'directory' | 'link'
  permissions: string
  owner: string
  group: string
  size: number
  modified: string
}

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

// ─── API Calls ──────────────────────────────────────────────────────────

export const sshApi = {
  // ── Server CRUD ──────────────────────────────────────────────────────

  createServer: async (data: CreateSshServerDTO) => {
    const res = await request<{ success: boolean; data: SshServer }>('/ssh/servers', { method: 'POST', body: data })
    return res.data
  },

  getServers: async () => {
    const res = await request<{ success: boolean; data: SshServer[] }>('/ssh/servers', { method: 'GET' })
    return res.data
  },

  getServer: async (id: string) => {
    const res = await request<{ success: boolean; data: SshServer }>(`/ssh/servers/${id}`, { method: 'GET' })
    return res.data
  },

  updateServer: async (id: string, data: Partial<CreateSshServerDTO>) => {
    const res = await request<{ success: boolean; data: SshServer }>(`/ssh/servers/${id}`, { method: 'PUT', body: data })
    return res.data
  },

  deleteServer: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/ssh/servers/${id}`, { method: 'DELETE' })
    return res.data
  },

  // ── Connection ───────────────────────────────────────────────────────

  testConnection: async (data: CreateSshServerDTO) => {
    const res = await request<{ success: boolean; data: TestConnectionResult }>('/ssh/servers/test', { method: 'POST', body: data })
    return res.data
  },

  connect: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/ssh/servers/${id}/connect`, { method: 'POST' })
    return res.data
  },

  // ── Containers ───────────────────────────────────────────────────────

  listContainers: async (serverId: string) => {
    const res = await request<{ success: boolean; data: DockerContainer[] }>(`/ssh/servers/${serverId}/containers`, { method: 'GET' })
    return res.data
  },

  getContainerDetail: async (serverId: string, containerId: string) => {
    const res = await request<{ success: boolean; data: DockerContainerDetail }>(`/ssh/servers/${serverId}/containers/${containerId}`, { method: 'GET' })
    return res.data
  },

  startContainer: async (serverId: string, containerId: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/ssh/servers/${serverId}/containers/${containerId}/start`, { method: 'POST' })
    return res.data
  },

  stopContainer: async (serverId: string, containerId: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/ssh/servers/${serverId}/containers/${containerId}/stop`, { method: 'POST' })
    return res.data
  },

  restartContainer: async (serverId: string, containerId: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/ssh/servers/${serverId}/containers/${containerId}/restart`, { method: 'POST' })
    return res.data
  },

  getContainerLogs: async (serverId: string, containerId: string, tail: number = 100, since?: string, until?: string) => {
    let url = `/ssh/servers/${serverId}/containers/${containerId}/logs`
    const params = new URLSearchParams()
    // tail = -1 means "all logs"
    params.set('tail', tail.toString())
    if (since) params.set('since', since)
    if (until) params.set('until', until)
    const queryString = params.toString()
    if (queryString) url += `?${queryString}`
    const res = await request<{ success: boolean; data: { logs: string } }>(url, { method: 'GET' })
    return res.data
  },

  /**
   * Theo dõi log trực tiếp (SSE). Dùng fetch thay EventSource để gửi token qua header
   * Authorization — không đặt token lên URL (lộ trong log proxy / lịch sử trình duyệt).
   * Trả về khi stream kết thúc; huỷ bằng AbortSignal.
   */
  streamContainerLogs: async (
    serverId: string,
    containerId: string,
    tail: number,
    onLine: (line: { message: string; timestamp?: string }) => void,
    signal: AbortSignal,
  ): Promise<void> => {
    const res = await fetch(`${API_BASE}/ssh/servers/${serverId}/containers/${containerId}/logs/stream?tail=${tail}`, {
      headers: { Authorization: `Bearer ${getAccessToken() || ''}`, Accept: 'text/event-stream' },
      signal,
    })
    if (!res.ok || !res.body) throw new Error(`Không mở được luồng log (HTTP ${res.status})`)
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) return
      buffer += decoder.decode(value, { stream: true })
      const events = buffer.split('\n\n')
      buffer = events.pop() ?? ''
      for (const evt of events) {
        const data = evt.split('\n').filter((l) => l.startsWith('data: ')).map((l) => l.slice(6)).join('\n')
        if (!data) continue
        const parsed = JSON.parse(data) as { message?: string; timestamp?: string; error?: string; done?: boolean }
        if (parsed.error) throw new Error(parsed.error)
        if (parsed.done) return
        if (parsed.message !== undefined) onLine({ message: parsed.message, timestamp: parsed.timestamp })
      }
    }
  },

  // ── Filesystem ───────────────────────────────────────────────────────

  listDirectories: async (serverId: string, path: string = '/') => {
    const res = await request<{ success: boolean; data: DirectoryEntry[] }>(`/ssh/servers/${serverId}/filesystem/list?path=${encodeURIComponent(path)}`, { method: 'GET' })
    return res.data
  },

  createDirectory: async (serverId: string, path: string, permissions: string = '755') => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/ssh/servers/${serverId}/filesystem/mkdir`, { method: 'POST', body: { path, permissions } })
    return res.data
  },

  setPermissions: async (serverId: string, path: string, permissions: string, recursive: boolean = false) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/ssh/servers/${serverId}/filesystem/chmod`, { method: 'POST', body: { path, permissions, recursive } })
    return res.data
  },

  // ── System Info ──────────────────────────────────────────────────────

  getDiskUsage: async (serverId: string) => {
    const res = await request<{ success: boolean; data: DiskUsage[] }>(`/ssh/servers/${serverId}/disk`, { method: 'GET' })
    return res.data
  },

  getSystemInfo: async (serverId: string) => {
    const res = await request<{ success: boolean; data: SystemInfo }>(`/ssh/servers/${serverId}/system-info`, { method: 'GET' })
    return res.data
  },

  // ── Password Verification & Interactive Terminal ─────────────────────

  verifyPassword: async (serverId: string, password: string) => {
    const res = await request<{ success: boolean; data: { verified: boolean } }>(`/ssh/servers/${serverId}/verify-password`, {
      method: 'POST',
      body: { password },
    })
    return res.data
  },

  streamTerminal: async (
    serverId: string,
    cols: number,
    rows: number,
    onEvent: (evt: { type: 'session' | 'output' | 'exit' | 'error'; sessionId?: string; data?: string; message?: string }) => void,
    signal: AbortSignal,
  ): Promise<void> => {
    const res = await fetch(`${API_BASE}/ssh/servers/${serverId}/terminal/stream?cols=${cols}&rows=${rows}`, {
      headers: { Authorization: `Bearer ${getAccessToken() || ''}`, Accept: 'text/event-stream' },
      signal,
    })
    if (!res.ok || !res.body) throw new Error(`Không mở được phiên terminal (HTTP ${res.status})`)
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) return
      buffer += decoder.decode(value, { stream: true })
      const events = buffer.split('\n\n')
      buffer = events.pop() ?? ''
      for (const evt of events) {
        const data = evt.split('\n').filter((l) => l.startsWith('data: ')).map((l) => l.slice(6)).join('\n')
        if (!data) continue
        const parsed = JSON.parse(data)
        onEvent(parsed)
        if (parsed.type === 'exit' || parsed.type === 'error') return
      }
    }
  },

  sendTerminalInput: async (serverId: string, sessionId: string, data: string) => {
    await request(`/ssh/servers/${serverId}/terminal/${sessionId}/input`, {
      method: 'POST',
      body: { data },
    })
  },

  resizeTerminal: async (serverId: string, sessionId: string, cols: number, rows: number) => {
    await request(`/ssh/servers/${serverId}/terminal/${sessionId}/resize`, {
      method: 'POST',
      body: { cols, rows },
    })
  },
}
