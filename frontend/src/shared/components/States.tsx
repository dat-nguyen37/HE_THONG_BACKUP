import { ReactNode } from 'react'
import { cn } from '../utils/cn'
import Button from './Button'
import Icon from './Icon'

export interface EmptyStateProps {
  icon?: string
  title: ReactNode
  description?: ReactNode
  /** Một hành động chính (thường là Button) */
  action?: ReactNode
  className?: string
  compact?: boolean
}

export function EmptyState({ icon = 'inbox', title, description, action, className, compact }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center gap-2', compact ? 'py-8 px-4' : 'py-14 px-6', className)}>
      <Icon name={icon} size={compact ? 36 : 48} className="text-outline mb-1" />
      <p className="text-headline-sm text-on-surface">{title}</p>
      {description && <p className="text-body-md text-on-surface-variant max-w-md">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export interface ErrorStateProps {
  title?: ReactNode
  message?: ReactNode
  onRetry?: () => void
  retrying?: boolean
  className?: string
  /** inline: banner gọn trong form/card; block: thay nội dung cả vùng */
  variant?: 'inline' | 'block'
}

export function ErrorState({ title = 'Không tải được dữ liệu', message, onRetry, retrying, className, variant = 'block' }: ErrorStateProps) {
  if (variant === 'inline') {
    return (
      <div role="alert" className={cn('flex items-start gap-3 rounded-md border border-error/30 bg-error/10 px-3 py-2.5', className)}>
        <Icon name="error" size={20} className="text-error mt-px" />
        <div className="flex-1 min-w-0 text-body-md">
          <p className="text-on-surface">{title}</p>
          {message && <p className="text-on-surface-variant text-body-sm mt-0.5 break-words">{message}</p>}
        </div>
        {onRetry && (
          <Button size="sm" variant="ghost" icon="refresh" loading={retrying} onClick={onRetry}>
            Thử lại
          </Button>
        )}
      </div>
    )
  }
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center text-center gap-2 py-12 px-6', className)}>
      <Icon name="cloud_off" size={44} className="text-error mb-1" />
      <p className="text-headline-sm text-on-surface">{title}</p>
      {message && <p className="text-body-md text-on-surface-variant max-w-md break-words">{message}</p>}
      {onRetry && (
        <Button className="mt-3" icon="refresh" loading={retrying} onClick={onRetry}>
          Thử lại
        </Button>
      )}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('bg-surface-container-high animate-pulse rounded', className)} />
}

/** N hàng skeleton cho bảng/danh sách */
export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col', className)} aria-busy="true" aria-label="Đang tải">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 h-12 px-4 border-t border-outline-variant first:border-t-0">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/6" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  )
}

export function Spinner({ size = 20, className, label = 'Đang tải' }: { size?: number; className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label} className={cn('inline-flex text-primary', className)}>
      <Icon name="progress_activity" size={size} spin />
    </span>
  )
}

/** Toàn vùng đang tải (lần đầu, chưa có skeleton riêng) */
export function LoadingBlock({ text = 'Đang tải...', className }: { text?: string; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-16 text-on-surface-variant', className)}>
      <Spinner size={28} />
      <span className="text-body-md">{text}</span>
    </div>
  )
}

export interface ProgressBarProps {
  value: number
  /** Hiện % bên phải */
  showValue?: boolean
  label?: ReactNode
  tone?: 'primary' | 'success' | 'warning' | 'error'
  className?: string
}

export function ProgressBar({ value, showValue, label, tone = 'primary', className }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round(value)))
  const fill = { primary: 'bg-primary-container', success: 'bg-success', warning: 'bg-warning', error: 'bg-error' }[tone]
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between text-body-sm">
          <span className="text-on-surface-variant">{label}</span>
          {showValue && <span className="text-on-surface tabular-nums">{pct}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full rounded-full bg-surface-container-highest overflow-hidden"
      >
        <div className={cn('h-full rounded-full transition-[width] duration-300', fill)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
