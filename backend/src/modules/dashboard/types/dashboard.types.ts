/**
 * Dashboard Types
 */

export interface DashboardOverview {
  totalConnections: number
  totalBackups: number
  totalStorageBytes: number
  backupsLast24h: number
  restoresLast24h: number
  unreadAlerts: number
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

export interface ConnectionHealthItem {
  id: string
  name: string
  type: string
  status: 'connected' | 'disconnected' | 'error'
  lastCheckedAt: string | null
  latencyMs: number | null
  errorMessage: string | null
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

export interface Alert {
  id: string
  type: string
  severity: string
  title: string
  message: string
  connectionName?: string
  isRead: boolean
  createdAt: string
}

export interface BackupTrendPoint {
  /** YYYY-MM-DD theo giờ Việt Nam */
  date: string
  completed: number
  failed: number
  totalSize: number
}

export interface UpcomingSchedule {
  id: string
  name: string
  type: 'db' | 'file'
  nextRunAt: string
}

export interface DashboardInsights {
  days: number
  trend: BackupTrendPoint[]
  backups: { completed: number; failed: number; cancelled: number; running: number; successRate: number | null; avgDurationMs: number | null }
  restores: { completed: number; failed: number; total: number }
  schedules: { total: number; active: number; failing: number; upcoming: UpcomingSchedule[] }
  sync: { jobsTotal: number; jobsActive: number; runsCompleted: number; runsFailed: number; runsPartial: number; filesSynced: number }
  storage: { usedBytes: number; capacityBytes: number }
}
