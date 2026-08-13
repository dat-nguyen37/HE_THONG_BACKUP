import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { alertsApi } from '../../../services/alertsApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'
import { Alert } from '../../../shared/types'

type FilterType = 'all' | 'unread' | 'error' | 'warning' | 'info'

export default function LogsPage() {
  const navigate = useNavigate()
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterType>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 10

  useEffect(() => { loadAlerts() }, [filter, page])

  async function loadAlerts() {
    setIsLoading(true)
    setError(null)
    try {
      const params: any = { page, limit }
      if (filter === 'unread') params.unreadOnly = true
      else if (filter === 'error' || filter === 'warning' || filter === 'info') {
        params.severity = filter
      }
      const result = await alertsApi.getAll(params)
      setAlerts(result.alerts)
      setTotalPages(result.totalPages)
      setTotal(result.total)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleMarkAsRead(id: string) {
    try {
      await alertsApi.markAsRead(id)
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, isRead: true } : a))
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleMarkAllAsRead() {
    try {
      await alertsApi.markAllAsRead()
      setAlerts(prev => prev.map(a => ({ ...a, isRead: true })))
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleDismiss(id: string) {
    try {
      await alertsApi.dismiss(id)
      setAlerts(prev => prev.filter(a => a.id !== id))
      setTotal(prev => prev - 1)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  function getSeverityIcon(severity: string) {
    switch (severity) {
      case 'error': return 'error'
      case 'warning': return 'warning'
      case 'info': return 'info'
      default: return 'notifications'
    }
  }

  function getSeverityColor(severity: string) {
    switch (severity) {
      case 'error': return 'text-red-400 bg-red-400/10'
      case 'warning': return 'text-yellow-400 bg-yellow-400/10'
      case 'info': return 'text-blue-400 bg-blue-400/10'
      default: return 'text-gray-400 bg-gray-400/10'
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString()
  }

  function navigateToRelated(alert: Alert) {
    if (alert.backupId) {
      navigate(`/backups/${alert.backupId}`)
    } else if (alert.restoreId) {
      navigate(`/restores/${alert.restoreId}`)
    } else if (alert.connectionId) {
      navigate(`/connections/${alert.connectionId}`)
    }
  }

  const unreadCount = alerts.filter(a => !a.isRead).length

  return (
    <DashboardLayout title="Logs">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-on-surface-variant text-sm">
            {total} alerts • {unreadCount} unread
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            className="px-4 py-2 text-primary hover:bg-primary/10 rounded-lg transition-colors text-sm"
          >
            Mark all as read
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">{error}</div>
      )}

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {(['all', 'unread', 'error', 'warning', 'info'] as FilterType[]).map(f => (
          <button
            key={f}
            onClick={() => { setFilter(f); setPage(1) }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === f
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
            {f === 'unread' && unreadCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-full">
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Alerts List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50"><circle className="path" cx="25" cy="25" fill="none" r="20" strokeWidth="5" /></svg>
        </div>
      ) : alerts.length === 0 ? (
        <div className="text-center py-20 bg-surface-container-low border border-outline-variant rounded-xl">
          <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">notifications_off</span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">No alerts</h2>
          <p className="text-on-surface-variant">All clear! No alerts to display.</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {alerts.map(alert => (
              <div
                key={alert.id}
                className={`bg-surface-container-low border border-outline-variant rounded-xl p-4 transition-all ${
                  !alert.isRead ? 'border-l-4 border-l-primary' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Severity Icon */}
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${getSeverityColor(alert.severity)}`}>
                    <span className="material-symbols-outlined text-[20px]">
                      {getSeverityIcon(alert.severity)}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-label-lg text-label-lg text-on-surface">{alert.title}</h3>
                      {!alert.isRead && (
                        <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                      )}
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${getSeverityColor(alert.severity)}`}>
                        {alert.severity}
                      </span>
                    </div>
                    <p className="text-on-surface-variant text-sm mb-2">{alert.message}</p>
                    <div className="flex items-center gap-4 text-xs text-on-surface-variant/60">
                      <span>{formatDate(alert.createdAt)}</span>
                      <span>Type: {alert.type.replace('_', ' ')}</span>
                      {(alert.backupId || alert.restoreId || alert.connectionId) && (
                        <button
                          onClick={() => navigateToRelated(alert)}
                          className="text-primary hover:underline"
                        >
                          View details →
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    {!alert.isRead && (
                      <button
                        onClick={() => handleMarkAsRead(alert.id)}
                        className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded-lg hover:bg-surface-container-high"
                        title="Mark as read"
                      >
                        <span className="material-symbols-outlined text-[18px]">mark_email_read</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleDismiss(alert.id)}
                      className="p-2 text-on-surface-variant hover:text-error transition-colors rounded-lg hover:bg-surface-container-high"
                      title="Dismiss"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 p-4 bg-surface-container-low border border-outline-variant rounded-xl">
              <span className="text-on-surface-variant text-sm">
                Page {page} of {totalPages} ({total} alerts)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                >
                  ← Previous
                </button>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  )
}
