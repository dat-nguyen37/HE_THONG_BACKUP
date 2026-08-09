/**
 * Files API Service
 */

import { request } from './api'

export type DatabaseType = 'postgresql' | 'mysql' | 'mongodb' | 'mssql'

export interface FileItem {
  id: string
  filename: string
  fileSize: number | null
  compressedSize: number | null
  filePath: string | null
  createdAt: string
}

export interface ConnectionTree {
  connectionId: string
  connectionName: string
  connectionType: DatabaseType
  databaseName: string
  retentionDays: number
  files: FileItem[]
  totalSize: number
  fileCount: number
}

export interface FileDetail {
  id: string
  filename: string
  connectionId: string
  connectionName: string
  connectionType: DatabaseType
  status: string
  fileSize: number | null
  compressedSize: number | null
  createdAt: string
  completedAt: string | null
  durationMs: number | null
  errorMessage: string | null
  type: string
  s3Key?: string
  s3Bucket?: string
  s3Region?: string
}

export interface StorageStats {
  totalBackups: number
  totalOriginalSize: number
  totalCompressedSize: number
  optimizedPercent: number
  capacityGB: number
  usedPercent: number
  byConnection: { connectionId: string; connectionName: string; connectionType: string; totalBackups: number; totalOriginalSize: number }[]
}

// ─── Helpers ────────────────────────────────────────────────────────────────

export function formatFileSize(bytes: number | null): string {
  if (bytes === null || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

export function formatRelativeTime(date: string | null): string {
  if (!date) return 'N/A'
  const d = new Date(date)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays === 1) return 'Yesterday'
  return d.toLocaleDateString()
}

const DB_TYPE_ICONS: Record<string, string> = {
  postgresql: 'pets',
  mysql: 'water_drop',
  mongodb: 'eco',
  mssql: 'storage',
}

export function getDbIcon(type: DatabaseType): string {
  return DB_TYPE_ICONS[type] || 'database'
}

// ─── API Calls ──────────────────────────────────────────────────────────────

export interface PaginatedDirectories {
  directories: ConnectionTree[]
  total: number
  page: number
  totalPages: number
}

export interface PaginatedFiles {
  files: FileItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export const filesApi = {
  getDirectories: async (page = 1, limit = 10) => {
    const res = await request<{ success: boolean; data: PaginatedDirectories }>(`/files/directories?page=${page}&limit=${limit}`, { method: 'GET' })
    return res.data
  },

  getFilesByConnection: async (connectionId: string, page = 1, limit = 10) => {
    const res = await request<{ success: boolean; data: PaginatedFiles }>(`/files/connection/${connectionId}/files?page=${page}&limit=${limit}`, { method: 'GET' })
    return res.data
  },

  getTree: async () => {
    const res = await request<{ success: boolean; data: ConnectionTree[] }>('/files/tree', { method: 'GET' })
    return res.data
  },

  getAll: async (params?: { page?: number; limit?: number; search?: string; connectionId?: string }) => {
    const query = new URLSearchParams()
    if (params?.page) query.set('page', params.page.toString())
    if (params?.limit) query.set('limit', params.limit.toString())
    if (params?.search) query.set('search', params.search)
    if (params?.connectionId) query.set('connectionId', params.connectionId)
    const res = await request<{ success: boolean; data: any }>(`/files?${query.toString()}`, { method: 'GET' })
    return res.data
  },

  getById: async (id: string) => {
    const res = await request<{ success: boolean; data: FileDetail }>(`/files/${id}`, { method: 'GET' })
    return res.data
  },

  getDownloadUrl: async (id: string) => {
    const res = await request<{ success: boolean; data: { url: string; filename: string } }>(`/files/${id}/download`, { method: 'GET' })
    return res.data
  },

  delete: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/files/${id}`, { method: 'DELETE' })
    return res.data
  },

  deleteByConnection: async (connectionId: string) => {
    const res = await request<{ success: boolean; data: { deletedCount: number } }>(`/files/connection/${connectionId}`, { method: 'DELETE' })
    return res.data
  },

  applyRetention: async () => {
    const res = await request<{ success: boolean; data: { connectionName: string; deletedCount: number }[] }>('/files/retention', { method: 'POST' })
    return res.data
  },

  getStats: async () => {
    const res = await request<{ success: boolean; data: StorageStats }>('/files/stats', { method: 'GET' })
    return res.data
  },
}
