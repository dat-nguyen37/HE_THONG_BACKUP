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

// ─── Helpers ────────────────────────────────────────────────────────────────

const STATUS_MAP: Record<string, { label: string; color: string; bgColor: string }> = {
  pending: { label: 'Pending', color: 'text-on-surface-variant', bgColor: 'bg-on-surface-variant/10' },
  downloading: { label: 'Downloading', color: 'text-primary', bgColor: 'bg-primary/10' },
  creating_safety_snapshot: { label: 'Snapshot', color: 'text-primary', bgColor: 'bg-primary/10' },
  restoring: { label: 'Restoring', color: 'text-primary', bgColor: 'bg-primary/10' },
  completed: { label: 'Completed', color: 'text-green-500', bgColor: 'bg-green-500/10' },
  failed: { label: 'Failed', color: 'text-error', bgColor: 'bg-error/10' },
  cancelled: { label: 'Cancelled', color: 'text-on-surface-variant', bgColor: 'bg-on-surface-variant/10' },
}

export function getStatusInfo(status: RestoreStatus) {
  return STATUS_MAP[status] || STATUS_MAP.pending
}

const LOG_COLORS: Record<string, string> = {
  info: 'text-on-surface',
  warning: 'text-yellow-500',
  error: 'text-error',
  debug: 'text-on-surface-variant',
}

export function getLogColor(level: LogLevel): string {
  return LOG_COLORS[level] || 'text-on-surface'
}

export function formatDurationMs(ms: number | null): string {
  if (!ms) return 'N/A'
  if (ms < 1000) return `${ms}ms`
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  return `${minutes}m ${seconds % 60}s`
}

// ─── API Calls ──────────────────────────────────────────────────────────────

export interface PaginatedRestores {
  items: Restore[]
  total: number
  page: number
  totalPages: number
}

export const restoresApi = {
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
