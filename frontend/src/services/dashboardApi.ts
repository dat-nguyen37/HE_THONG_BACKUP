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
