/**
 * Backups API Service
 * Matches backend backup.routes.ts
 */

import { request } from './api'

// ─── Types ──────────────────────────────────────────────────────────────────

export type BackupStatus = 'pending' | 'dumping' | 'compressing' | 'uploading' | 'completed' | 'failed' | 'cancelled'
export type DatabaseType = 'postgresql' | 'mysql' | 'mongodb' | 'mssql'

export interface Backup {
  id: string
  connectionId: string
  connectionName: string
  connectionType: DatabaseType
  type: 'manual' | 'scheduled'
  status: BackupStatus
  progress: number
  filename: string | null
  fileSize: number | null
  compressedSize: number | null
  startedAt: string
  completedAt: string | null
  durationMs: number | null
  checksum?: string | null
  errorMessage: string | null
  createdBy: string
  createdAt: string
}

export interface BackupListParams {
  page?: number
  limit?: number
  connectionId?: string
  status?: string
  search?: string
}

export interface PaginatedBackups {
  items: Backup[]
  total: number
  page: number
  totalPages: number
}

export interface BackupProgress {
  backupId: string
  status: BackupStatus
  progress: number
  currentStage: string
  elapsedMs: number
  estimatedRemainingMs: number | null
  dumpSize: number | null
  totalSize: number | null
}

export interface BackupStats {
  totalBackups: number
  successfulBackups: number
  failedBackups: number
  totalSizeBytes: number
  lastBackupAt: string | null
}

// ─── Helpers ────────────────────────────────────────────────────────────────

export function formatFileSize(bytes: number | null): string {
  if (bytes === null || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

export function formatDuration(ms: number | null): string {
  if (!ms) return 'N/A'
  if (ms < 1000) return `${ms}ms`
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}m ${remainingSeconds}s`
}

export function formatTimestamp(date: string | null): string {
  if (!date) return 'N/A'
  return new Date(date).toLocaleString()
}

// ─── API Calls ──────────────────────────────────────────────────────────────

export const backupsApi = {
  /** POST /api/backups */
  create: async (connectionId: string) => {
    const res = await request<{ success: boolean; data: Backup }>('/backups', { method: 'POST', body: { connectionId } })
    return res.data
  },

  /** GET /api/backups — phân trang + lọc theo kết nối / trạng thái / tên */
  getAll: async (params: BackupListParams = {}) => {
    const q = new URLSearchParams()
    q.set('page', String(params.page ?? 1))
    q.set('limit', String(params.limit ?? 20))
    if (params.connectionId) q.set('connectionId', params.connectionId)
    if (params.status) q.set('status', params.status)
    if (params.search) q.set('search', params.search)
    const res = await request<{ success: boolean; data: PaginatedBackups }>(`/backups?${q.toString()}`, { method: 'GET' })
    return res.data
  },

  /** GET /api/backups/:id */
  getById: async (id: string) => {
    const res = await request<{ success: boolean; data: Backup }>(`/backups/${id}`, { method: 'GET' })
    return res.data
  },

  /** GET /api/backups/:id/progress */
  getProgress: async (id: string) => {
    const res = await request<{ success: boolean; data: BackupProgress | null }>(`/backups/${id}/progress`, { method: 'GET' })
    return res.data
  },

  /** POST /api/backups/:id/cancel */
  cancel: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/backups/${id}/cancel`, { method: 'POST' })
    return res.data
  },

  /** GET /api/backups/connection/:connectionId */
  getByConnection: async (connectionId: string) => {
    const res = await request<{ success: boolean; data: Backup[] }>(`/backups/connection/${connectionId}`, { method: 'GET' })
    return res.data
  },

  /** GET /api/backups/stats */
  getStats: async () => {
    const res = await request<{ success: boolean; data: BackupStats }>('/backups/stats', { method: 'GET' })
    return res.data
  },
}
