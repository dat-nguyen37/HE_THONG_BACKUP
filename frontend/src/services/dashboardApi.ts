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

export interface ConnectionHealthSummary {
  dbTotal: number
  dbConnected: number
  dbDisconnected: number
  sshTotal: number
  sshConnected: number
  sshDisconnected: number
  lastCheckedAt: string | null
}

export interface BackupTrendPoint {
  /** YYYY-MM-DD theo giờ Việt Nam */
  date: string
  completed: number
  failed: number
  totalSize: number
}

export interface DashboardInsights {
  days: number
  trend: BackupTrendPoint[]
  backups: { completed: number; failed: number; cancelled: number; running: number; successRate: number | null; avgDurationMs: number | null }
  restores: { completed: number; failed: number; total: number }
  schedules: { total: number; active: number; failing: number; upcoming: { id: string; name: string; type: 'db' | 'file'; nextRunAt: string }[] }
  sync: { jobsTotal: number; jobsActive: number; runsCompleted: number; runsFailed: number; runsPartial: number; filesSynced: number }
  storage: { usedBytes: number; capacityBytes: number }
}

export const dashboardApi = {
  getInsights: async (days = 14) => {
    const res = await request<{ success: boolean; data: DashboardInsights }>(`/dashboard/insights?days=${days}`, { method: 'GET' })
    return res.data
  },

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


  getHealthSummary: async () => {
    const res = await request<{ success: boolean; data: ConnectionHealthSummary }>('/dashboard/health', { method: 'GET' })
    return res.data
  },
}
