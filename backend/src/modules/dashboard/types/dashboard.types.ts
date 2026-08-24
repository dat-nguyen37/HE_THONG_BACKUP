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
