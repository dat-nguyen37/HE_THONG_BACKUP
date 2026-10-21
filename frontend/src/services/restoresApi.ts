/**
 * Restores API Service
 * Matches backend restore.routes.ts
 */

import { request } from './api'

// ─── Types ──────────────────────────────────────────────────────────────────

export type RestoreStatus = 'pending' | 'downloading' | 'creating_safety_snapshot' | 'restoring' | 'completed' | 'failed' | 'cancelled'
export type LogLevel = 'info' | 'warning' | 'error' | 'debug'

export interface Restore {
  id: string
  backupId: string
  backupFilename: string
  sourceConnectionId: string
  sourceConnectionName: string
  targetConnectionId: string
  targetConnectionName: string
  targetDatabaseName: string
  safetySnapshotId: string | null
  safetySnapshotCreated: boolean
  status: RestoreStatus
  progress: number
  currentStage: string | null
  startedAt: string | null
  completedAt: string | null
  durationMs: number | null
  errorMessage: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface RestoreLog {
  id: string
  restoreId: string
  level: LogLevel
  stage: string
  message: string
  details: any | null
  createdAt: string
}

export interface RestoreProgress {
  restoreId: string
  status: RestoreStatus
  progress: number
  currentStage: string | null
  elapsedMs: number
  estimatedRemainingMs: number | null
}

// ─── API Calls ──────────────────────────────────────────────────────────────

export interface PaginatedRestores {
  items: Restore[]
  total: number
  page: number
  totalPages: number
}

export interface RestoreStats {
  total: number
  completed: number
  failed: number
  cancelled: number
  running: number
  /** % thành công trên số lượt đã kết thúc (null khi chưa có lượt nào) */
  successRate: number | null
  avgDurationMs: number | null
}

export const restoresApi = {
  /** GET /api/restores/stats */
  getStats: async () => {
    const res = await request<{ success: boolean; data: RestoreStats }>('/restores/stats', { method: 'GET' })
    return res.data
  },

  /** POST /api/restores */
  create: async (data: { backupId: string; targetConnectionId: string; targetDatabaseName: string; confirmDatabaseName: string }) => {
    const res = await request<{ success: boolean; data: Restore }>('/restores', { method: 'POST', body: data })
    return res.data
  },

  /** GET /api/restores */
  getAll: async (page = 1, limit = 20) => {
    const res = await request<{ success: boolean; data: PaginatedRestores }>(`/restores?page=${page}&limit=${limit}`, { method: 'GET' })
    return res.data
  },

  /** GET /api/restores/:id */
  getById: async (id: string) => {
    const res = await request<{ success: boolean; data: Restore }>(`/restores/${id}`, { method: 'GET' })
    return res.data
  },

  /** GET /api/restores/:id/progress */
  getProgress: async (id: string) => {
    const res = await request<{ success: boolean; data: RestoreProgress | null }>(`/restores/${id}/progress`, { method: 'GET' })
    return res.data
  },

  /** GET /api/restores/:id/logs */
  getLogs: async (id: string) => {
    const res = await request<{ success: boolean; data: RestoreLog[] }>(`/restores/${id}/logs`, { method: 'GET' })
    return res.data
  },

  /** POST /api/restores/:id/cancel */
  cancel: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/restores/${id}/cancel`, { method: 'POST' })
    return res.data
  },
}
