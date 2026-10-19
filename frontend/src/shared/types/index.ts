/**
 * Shared types used across multiple modules
 */

// ─── Database Types ──────────────────────────────────────────────────────────

export type DatabaseType = 'postgresql' | 'mysql' | 'mongodb' | 'mssql'

// ─── Database Type Visual Config ─────────────────────────────────────────────

export interface DbTypeConfig {
  icon: string
  color: string
  label: string
  port: number
}

// Nguồn duy nhất cho nhãn/màu/port theo loại CSDL. Màu chỉ dùng cho ô vuông nhỏ cạnh tên (DbTypeTag),
// icon trung tính "database" cho mọi loại (DESIGN.md §5).
export const DB_TYPE_CONFIG: Record<DatabaseType, DbTypeConfig> = {
  postgresql: { icon: 'database', color: '#4f86c6', label: 'PostgreSQL', port: 5432 },
  mysql: { icon: 'database', color: '#e48e00', label: 'MySQL', port: 3306 },
  mongodb: { icon: 'database', color: '#4fa94d', label: 'MongoDB', port: 27017 },
  mssql: { icon: 'database', color: '#d9534f', label: 'MSSQL', port: 1433 },
}

export const DB_TYPE_COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(DB_TYPE_CONFIG).map(([k, v]) => [k, v.color]),
)

export function getDbTypeConfig(type: string | null | undefined): DbTypeConfig {
  return DB_TYPE_CONFIG[type as DatabaseType] ?? { icon: 'database', color: '#6b7480', label: type || 'Không rõ', port: 0 }
}

// ─── Connection Types ────────────────────────────────────────────────────────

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

// ─── Backup Types ────────────────────────────────────────────────────────────

export type BackupStatus = 'pending' | 'dumping' | 'compressing' | 'uploading' | 'completed' | 'failed' | 'cancelled'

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
  errorMessage: string | null
  createdBy: string
  createdAt: string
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

// ─── File Types ──────────────────────────────────────────────────────────────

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

// ─── Restore Types ───────────────────────────────────────────────────────────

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

// ─── Schedule Types ──────────────────────────────────────────────────────────

export type ScheduleStatus = 'completed' | 'failed' | 'skipped'

export interface Schedule {
  id: string
  connectionId: string
  connectionName: string
  connectionType: string
  name: string
  cronExpression: string
  timezone: string
  isActive: boolean
  lastRunAt: string | null
  lastRunStatus: ScheduleStatus | null
  nextRunAt: string | null
  consecutiveFailures: number
  lastErrorMessage: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface CreateScheduleDTO {
  connectionId: string
  name: string
  cronExpression: string
  timezone?: string
}

export interface UpdateScheduleDTO {
  name?: string
  cronExpression?: string
  timezone?: string
}

export interface CronValidation {
  valid: boolean
  error?: string
  description: string
}

export interface PaginatedSchedules {
  items: Schedule[]
  total: number
  page: number
  limit: number | null
}

// ─── Settings Types ──────────────────────────────────────────────────────────

export interface EmailConfig {
  id: string
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  smtpUser: string
  smtpFromEmail: string
  smtpFromName: string
  isActive: boolean
  lastTestedAt: string | null
  lastTestStatus: string | null
  lastTestError: string | null
  createdAt: string
  updatedAt: string
}

export interface EmailRecipient {
  id: string
  email: string
  name: string | null
  notifyOnBackupSuccess: boolean
  notifyOnBackupFailure: boolean
  notifyOnRestoreSuccess: boolean
  notifyOnRestoreFailure: boolean
  isActive: boolean
  isVerified: boolean
  verifiedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NotificationPreference {
  id: string
  notifyOnBackupSuccess: boolean
  notifyOnBackupFailure: boolean
  notifyOnRestoreSuccess: boolean
  notifyOnRestoreFailure: boolean
  notifyOnScheduleMissed: boolean
  maxEmailsPerHour: number
  createdAt: string
  updatedAt: string
}

// ─── Alert Types ─────────────────────────────────────────────────────────────

export interface Alert {
  id: string
  type: string
  severity: string
  title: string
  message: string
  connectionId: string | null
  backupId: string | null
  restoreId: string | null
  isRead: boolean
  isDismissed: boolean
  createdAt: string
}

export interface PaginatedAlerts {
  alerts: Alert[]
  total: number
  page: number
  totalPages: number
}

// ─── Dashboard Types ─────────────────────────────────────────────────────────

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

// ─── Retention Types ─────────────────────────────────────────────────────────

export interface RetentionConfig {
  id: string
  connectionId: string
  connectionName?: string
  connectionType?: string
  name: string
  retentionDays: number
  fileTypes: string[]
  isActive: boolean
  lastRunAt: string | null
  lastDeletedCount: number
  createdAt: string
  updatedAt: string
}

export const FILE_TYPE_OPTIONS = [
  { value: '*', label: 'All files' },
  { value: 'sql', label: 'SQL dumps (.sql)' },
  { value: 'dump', label: 'PostgreSQL dumps (.dump)' },
  { value: 'gz', label: 'Gzip archives (.gz)' },
  { value: 'bak', label: 'MSSQL backups (.bak)' },
  { value: 'bson', label: 'MongoDB dumps (.bson)' },
]

// ─── 2FA Types ───────────────────────────────────────────────────────────────

export interface TwoFactorSetupResponse {
  qrCodeUrl: string
  secret: string
  backupCodes: string[]
}

export interface TwoFactorStatus {
  isEnabled: boolean
  enabledAt: string | null
  lastUsedAt: string | null
  backupCodesRemaining: number
}
