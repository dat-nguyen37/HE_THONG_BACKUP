/**
 * Shared formatting utilities
 * Consolidates duplicate helpers from service files
 */

// ─── File Size ───────────────────────────────────────────────────────────────

export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

// ─── Duration ────────────────────────────────────────────────────────────────

export function formatDuration(ms: number | null): string {
  if (!ms) return 'N/A'
  if (ms < 1000) return `${ms}ms`
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}m ${remainingSeconds}s`
}

// ─── Timestamp ───────────────────────────────────────────────────────────────

export function formatTimestamp(date: string | null): string {
  if (!date) return 'N/A'
  return new Date(date).toLocaleString()
}

// ─── Relative Time ───────────────────────────────────────────────────────────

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

// ─── Next Run (for schedules) ────────────────────────────────────────────────

export function formatNextRun(date: string | null): string {
  if (!date) return 'N/A'
  const d = new Date(date)
  const now = new Date()
  const diffMs = d.getTime() - now.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMs < 0) return 'Overdue'
  if (diffMins < 60) return `in ${diffMins}m`
  if (diffHours < 24) return `in ${diffHours}h`
  return `in ${diffDays}d`
}

// ─── Cron Description ────────────────────────────────────────────────────────

export function describeCron(expression: string): string {
  const parts = expression.trim().split(/\s+/)
  if (parts.length !== 5) return expression

  const [min, hour, dom, month, dow] = parts

  if (min === '0' && hour === '*' && dom === '*' && month === '*' && dow === '*')
    return 'Every hour'
  if (min === '0' && hour === '0' && dom === '*' && month === '*' && dow === '*')
    return 'Every day at midnight'
  if (min === '0' && hour === '2' && dom === '*' && month === '*' && dow === '*')
    return 'Every day at 2:00 AM'
  if (min === '0' && hour === '2' && dom === '*' && month === '*' && dow === '0')
    return 'Every Sunday at 2:00 AM'
  if (min === '0' && hour === '2' && dom === '1' && month === '*' && dow === '*')
    return '1st of every month at 2:00 AM'

  return expression
}

// ─── Database Icons ──────────────────────────────────────────────────────────

const DB_TYPE_ICONS: Record<string, string> = {
  postgresql: 'pets',
  mysql: 'water_drop',
  mongodb: 'eco',
  mssql: 'storage',
}

export function getDbIcon(type: string): string {
  return DB_TYPE_ICONS[type] || 'database'
}

// ─── Restore Status Info ─────────────────────────────────────────────────────

const RESTORE_STATUS_MAP: Record<string, { label: string; color: string; bgColor: string }> = {
  pending: { label: 'Pending', color: 'text-on-surface-variant', bgColor: 'bg-on-surface-variant/10' },
  downloading: { label: 'Downloading', color: 'text-primary', bgColor: 'bg-primary/10' },
  creating_safety_snapshot: { label: 'Snapshot', color: 'text-primary', bgColor: 'bg-primary/10' },
  restoring: { label: 'Restoring', color: 'text-primary', bgColor: 'bg-primary/10' },
  completed: { label: 'Completed', color: 'text-green-500', bgColor: 'bg-green-500/10' },
  failed: { label: 'Failed', color: 'text-error', bgColor: 'bg-error/10' },
  cancelled: { label: 'Cancelled', color: 'text-on-surface-variant', bgColor: 'bg-on-surface-variant/10' },
}

export function getRestoreStatusInfo(status: string) {
  return RESTORE_STATUS_MAP[status] || RESTORE_STATUS_MAP.pending
}

// ─── Log Colors ──────────────────────────────────────────────────────────────

const LOG_COLORS: Record<string, string> = {
  info: 'text-on-surface',
  warning: 'text-yellow-500',
  error: 'text-error',
  debug: 'text-on-surface-variant',
}

export function getLogColor(level: string): string {
  return LOG_COLORS[level] || 'text-on-surface'
}
