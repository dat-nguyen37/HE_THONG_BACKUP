/**
 * Dashboard API Service
 */

import { request } from './api'

export interface DashboardOverview {
  totalConnections: number
  totalBackups: number
  totalStorageBytes: number
  backupsLast24h: number
  restoresLast24h: number
  unreadAlerts: number
}

export interface RecentActivity {
  id: string
  type: 'backup' | 'restore'
  connectionName: string
  connectionType: string
  status: string
  startedAt: string | null
  completedAt: string | null
  errorMessage: string | null
}

export interface StorageByConnection {
  connectionId: string
  connectionName: string
  connectionType: string
  totalSize: number
  backupCount: number
}

export interface StorageByTime {
  date: string
  totalSize: number
  backupCount: number
}

export interface ConnectionHealthSummary {
  dbTotal: number
  dbConnected: number
  dbDisconnected: number
  sshTotal: number
  sshConnected: number
  sshDisconnected: number
  lastCheckedAt: string | null
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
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
  return `${diffDays}d ago`
}

export const dashboardApi = {
  getOverview: async () => {
    const res = await request<{ success: boolean; data: DashboardOverview }>('/dashboard/overview', { method: 'GET' })
    return res.data
  },

  getRecentActivity: async (limit = 10) => {
    const res = await request<{ success: boolean; data: RecentActivity[] }>(`/dashboard/recent-activity?limit=${limit}`, { method: 'GET' })
    return res.data
  },

  getStorageByConnection: async () => {
    const res = await request<{ success: boolean; data: StorageByConnection[] }>('/dashboard/storage-by-connection', { method: 'GET' })
    return res.data
  },

  getStorageByTime: async (days = 7) => {
    const res = await request<{ success: boolean; data: StorageByTime[] }>(`/dashboard/storage-by-time?days=${days}`, { method: 'GET' })
    return res.data
  },

  getHealthSummary: async () => {
    const res = await request<{ success: boolean; data: ConnectionHealthSummary }>('/dashboard/health', { method: 'GET' })
    return res.data
  },
}
