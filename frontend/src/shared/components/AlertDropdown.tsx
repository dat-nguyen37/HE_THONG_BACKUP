import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAlerts, useDismissAlert, useMarkAllAsRead, useMarkAsRead, useUnreadCount } from '../../modules/logs/hooks/useAlerts'
import { formatRelativeTime } from '../utils/format'
import { cn } from '../utils/cn'
import Icon from './Icon'
import { IconButton } from './Button'
import { EmptyState, Spinner } from './States'

export const SEVERITY_META: Record<string, { icon: string; className: string; label: string }> = {
  error: { icon: 'error', className: 'text-error', label: 'Lỗi' },
  warning: { icon: 'warning', className: 'text-warning', label: 'Cảnh báo' },
  info: { icon: 'info', className: 'text-info', label: 'Thông tin' },
}

/** Chuông ở header: xem nhanh 10 cảnh báo mới nhất, đầy đủ ở trang /alerts */
export default function AlertDropdown() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const unreadQuery = useUnreadCount()
  const alertsQuery = useAlerts({ limit: 10 }, { enabled: open })
  const markAsRead = useMarkAsRead()
  const markAll = useMarkAllAsRead()
  const dismiss = useDismissAlert()

  const unread = unreadQuery.data ?? 0
  const alerts = alertsQuery.data?.alerts ?? []

  useEffect(() => {
    if (!open) return
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={unread > 0 ? `Cảnh báo, ${unread} chưa đọc` : 'Cảnh báo'}
        aria-expanded={open}
        title="Cảnh báo"
        className="relative h-9 w-9 inline-flex items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
      >
        <Icon name="notifications" size={20} filled={open} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-error text-on-error text-[10px] font-semibold leading-4 text-center tabular-nums">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-[min(380px,calc(100vw-2rem))] bg-surface-raised border border-outline-variant rounded-lg shadow-pop z-50 overflow-hidden origin-top-right animate-scale-in">
          <div className="flex items-center justify-between gap-2 px-4 h-12 border-b border-outline-variant">
            <p className="text-label-lg text-on-surface">Cảnh báo</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
                className="text-body-sm text-primary hover:underline disabled:opacity-50"
              >
                Đánh dấu đã đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-[420px] overflow-y-auto">
            {alertsQuery.isLoading ? (
              <div className="flex justify-center py-10">
                <Spinner />
              </div>
            ) : alerts.length === 0 ? (
              <EmptyState compact icon="notifications_off" title="Không có cảnh báo" />
            ) : (
              <ul>
                {alerts.map((a) => {
                  const sev = SEVERITY_META[a.severity] ?? { icon: 'notifications', className: 'text-outline', label: '' }
                  return (
                    <li
                      key={a.id}
                      className={cn(
                        'group flex items-start gap-3 px-4 py-3 border-b border-outline-variant last:border-b-0',
                        !a.isRead && 'bg-surface-container-high/50',
                      )}
                    >
                      <Icon name={sev.icon} size={20} className={cn('mt-0.5', sev.className)} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-body-md text-on-surface font-medium truncate">{a.title}</p>
                          {!a.isRead && <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" aria-label="Chưa đọc" />}
                        </div>
                        <p className="text-body-sm text-on-surface-variant line-clamp-2">{a.message}</p>
                        <p className="text-body-sm text-outline mt-0.5" title={a.createdAt}>
                          {formatRelativeTime(a.createdAt)}
                        </p>
                      </div>
                      <div className="flex flex-col gap-0.5 opacity-70 group-hover:opacity-100">
                        {!a.isRead && <IconButton icon="done" label="Đánh dấu đã đọc" size="sm" onClick={() => markAsRead.mutate(a.id)} />}
                        <IconButton icon="close" label="Ẩn cảnh báo" size="sm" onClick={() => dismiss.mutate(a.id)} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <Link
            to="/alerts"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1 h-11 border-t border-outline-variant text-body-md text-primary hover:bg-surface-container-high"
          >
            Xem tất cả
            <Icon name="arrow_forward" size={16} />
          </Link>
        </div>
      )}
    </div>
  )
}
