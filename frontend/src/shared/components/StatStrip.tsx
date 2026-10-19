import { ReactNode } from 'react'
import { cn } from '../utils/cn'
import Icon from './Icon'
import { Skeleton } from './States'

export type StatTone = 'primary' | 'success' | 'warning' | 'error' | 'tertiary' | 'neutral'

const TILE: Record<StatTone, string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  error: 'bg-error/10 text-error',
  tertiary: 'bg-tertiary/10 text-tertiary',
  neutral: 'bg-surface-container-high text-on-surface-variant',
}

export interface StatItem {
  label: string
  icon: string
  value: ReactNode
  tone?: StatTone
  hint?: ReactNode
}

/** Dải số liệu tóm tắt ở đầu trang danh sách. items = undefined → skeleton. */
export default function StatStrip({ items, className }: { items: StatItem[] | undefined; className?: string }) {
  if (!items) {
    return (
      <div className={cn('grid grid-cols-2 lg:grid-cols-4 gap-3', className)}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[76px] rounded-lg" />
        ))}
      </div>
    )
  }
  return (
    <div className={cn('grid grid-cols-2 lg:grid-cols-4 gap-3 stagger', className)}>
      {items.map((it) => (
        <div key={it.label} className="flex items-center gap-3 rounded-lg border border-outline-variant bg-surface-container-low shadow-card px-4 py-3.5 min-w-0">
          <span className={cn('h-10 w-10 rounded-lg flex items-center justify-center shrink-0', TILE[it.tone ?? 'primary'])}>
            <Icon name={it.icon} size={20} filled />
          </span>
          <div className="min-w-0">
            <p className="text-body-sm text-on-surface-variant truncate">{it.label}</p>
            <p className="text-headline-md text-on-surface tabular-nums leading-tight truncate">
              {it.value}
              {it.hint && <span className="text-body-sm text-outline font-normal ml-1.5">{it.hint}</span>}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}
