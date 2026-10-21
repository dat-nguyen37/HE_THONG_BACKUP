/**
 * Connections API Service
 * Matches backend connection.routes.ts
 */

import { request } from './api'

// ─── Types ──────────────────────────────────────────────────────────────────

export type DatabaseType = 'postgresql' | 'mysql' | 'mongodb' | 'mssql'
export type ConnectionStatus = 'connected' | 'error' | 'disconnected' | 'testing'

export interface Connection {
  id: string
  name: string
  type: DatabaseType
  host: string
  port: number
  username: string
  databaseName: string
  uri: string | null
  status: ConnectionStatus
  lastPingAt: string | null
  lastPingMs: number | null
  /** Dung lượng CSDL ở lần kiểm tra kết nối thành công gần nhất (null = chưa đo được) */
  sizeBytes: number | null
  sizeCheckedAt: string | null
  errorMessage: string | null
  retentionDays: number
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface CreateConnectionDTO {
  name: string
  type: DatabaseType
  host: string
  port: number
  username: string
  password: string
  databaseName: string
  uri?: string
}

export interface UpdateConnectionDTO {
  name?: string
  type?: DatabaseType
  host?: string
  port?: number
  username?: string
  password?: string
  databaseName?: string
  uri?: string
}

export interface TestConnectionResult {
  success: boolean
  message: string
  latencyMs?: number
}

export interface ConnectionStats {
  totalConnections: number
  connectedCount: number
  errorCount: number
  disconnectedCount: number
}

export interface ConnectionHealth {
  total: number
  connected: number
  errors: string[]
  uptime: number
  lastSync: string
}

// ─── API Calls ──────────────────────────────────────────────────────────────

export const connectionsApi = {
  /** GET /api/connections */
  getAll: async () => {
    const res = await request<{ success: boolean; data: Connection[] }>('/connections', { method: 'GET' })
    return res.data
  },

  /** GET /api/connections/:id */
  getById: async (id: string) => {
    const res = await request<{ success: boolean; data: Connection }>(`/connections/${id}`, { method: 'GET' })
    return res.data
  },

  /** POST /api/connections */
  create: async (data: CreateConnectionDTO) => {
    const res = await request<{ success: boolean; data: Connection }>('/connections', { method: 'POST', body: data })
    return res.data
  },

  /** PUT /api/connections/:id */
  update: async (id: string, data: UpdateConnectionDTO) => {
    const res = await request<{ success: boolean; data: Connection }>(`/connections/${id}`, { method: 'PUT', body: data })
    return res.data
  },

  /** DELETE /api/connections/:id */
  delete: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/connections/${id}`, { method: 'DELETE' })
    return res.data
  },

  /** POST /api/connections/:id/test */
  test: async (id: string) => {
    const res = await request<{ success: boolean; data: TestConnectionResult }>(`/connections/${id}/test`, { method: 'POST' })
    return res.data
  },

  /** POST /api/connections/test-new */
  testNew: async (data: CreateConnectionDTO) => {
    const res = await request<{ success: boolean; data: TestConnectionResult }>('/connections/test-new', { method: 'POST', body: data })
    return res.data
  },

  /** GET /api/connections/stats */
  getStats: async () => {
    const res = await request<{ success: boolean; data: ConnectionStats }>('/connections/stats', { method: 'GET' })
    return res.data
  },

  /** GET /api/connections/health */
  getHealth: async () => {
    const res = await request<{ success: boolean; data: ConnectionHealth }>('/connections/health', { method: 'GET' })
    return res.data
  },
}
