import { useState, useEffect, useRef } from 'react'
import { alertsApi } from '../../services/alertsApi'
import type { Alert } from '../types'

interface AlertDropdownProps {
  unreadCount: number
  onCountChange: (count: number) => void
}

export default function AlertDropdown({ unreadCount, onCountChange }: AlertDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (isOpen) {
      loadAlerts()
    }
  }, [isOpen])

  async function loadAlerts() {
    setIsLoading(true)
    try {
      const result = await alertsApi.getAll({ limit: 20 })
      setAlerts(result.alerts)
    } catch (err) {
      console.error('Failed to load alerts:', err)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleMarkAsRead(id: string) {
    try {
      await alertsApi.markAsRead(id)
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, isRead: true } : a))
      onCountChange(Math.max(0, unreadCount - 1))
    } catch (err) {
      console.error('Failed to mark as read:', err)
    }
  }

  async function handleMarkAllAsRead() {
    try {
      await alertsApi.markAllAsRead()
      setAlerts(prev => prev.map(a => ({ ...a, isRead: true })))
      onCountChange(0)
    } catch (err) {
      console.error('Failed to mark all as read:', err)
    }
  }

  async function handleDismiss(id: string) {
    try {
      await alertsApi.dismiss(id)
      setAlerts(prev => prev.filter(a => a.id !== id))
      if (!alerts.find(a => a.id === id)?.isRead) {
        onCountChange(Math.max(0, unreadCount - 1))
      }
    } catch (err) {
      console.error('Failed to dismiss:', err)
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
      case 'error': return 'text-red-400'
      case 'warning': return 'text-yellow-400'
      case 'info': return 'text-blue-400'
      default: return 'text-gray-400'
    }
  }

  function formatTime(dateString: string) {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays === 1) return 'Yesterday'
    return date.toLocaleDateString()
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors p-2 rounded-lg hover:bg-surface-container-high"
      >
        notifications
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-96 bg-surface-container-low border border-outline-variant rounded-xl shadow-xl z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant">
            <h3 className="font-label-lg text-label-lg text-on-surface">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="text-primary text-sm hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>

          {/* Alerts List */}
          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <svg className="spinner" viewBox="0 0 50 50"><circle className="path" cx="25" cy="25" fill="none" r="20" strokeWidth="5" /></svg>
              </div>
            ) : alerts.length === 0 ? (
              <div className="py-8 text-center text-on-surface-variant text-sm">
                No notifications
              </div>
            ) : (
              alerts.map(alert => (
                <div
                  key={alert.id}
                  className={`px-4 py-3 border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high transition-colors ${
                    !alert.isRead ? 'bg-surface-container-highest/50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`material-symbols-outlined text-[20px] mt-0.5 ${getSeverityColor(alert.severity)}`}>
                      {getSeverityIcon(alert.severity)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-on-surface text-sm font-medium truncate">{alert.title}</p>
                        {!alert.isRead && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-on-surface-variant text-xs mt-0.5 line-clamp-2">{alert.message}</p>
                      <p className="text-on-surface-variant/60 text-[10px] mt-1">{formatTime(alert.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {!alert.isRead && (
                        <button
                          onClick={() => handleMarkAsRead(alert.id)}
                          className="p-1 text-on-surface-variant hover:text-primary transition-colors"
                          title="Mark as read"
                        >
                          <span className="material-symbols-outlined text-[16px]">mark_email_read</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleDismiss(alert.id)}
                        className="p-1 text-on-surface-variant hover:text-error transition-colors"
                        title="Dismiss"
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
