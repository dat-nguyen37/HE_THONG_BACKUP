import { ReactNode, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { cn } from '../utils/cn'
import Icon from './Icon'

export interface TabItem<K extends string = string> {
  key: K
  label: ReactNode
  icon?: string
  count?: number
}

export interface TabsProps<K extends string> {
  tabs: TabItem<K>[]
  active: K
  onChange: (key: K) => void
  /** underline: tab chính của trang · segment: lựa chọn con gọn trong card */
  variant?: 'underline' | 'segment'
  className?: string
}

/** Tabs (DESIGN.md §7.8): gạch chân 2px primary cho tab active, số đếm dạng pill. */
export default function Tabs<K extends string>({ tabs, active, onChange, variant = 'underline', className }: TabsProps<K>) {
  if (variant === 'segment') {
    return (
      <div role="tablist" className={cn('inline-flex gap-1 p-1 rounded-md bg-surface-container-lowest border border-outline-variant', className)}>
        {tabs.map((t) => {
          const on = t.key === active
          return (
            <button
              key={t.key}
              role="tab"
              type="button"
              aria-selected={on}
              onClick={() => onChange(t.key)}
              className={cn(
                'inline-flex items-center gap-1.5 h-7 px-3 rounded text-body-sm font-medium transition-colors',
                on ? 'bg-surface-container-highest text-on-surface' : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              {t.icon && <Icon name={t.icon} size={16} filled={on} />}
              {t.label}
              {t.count !== undefined && <span className="tabular-nums text-outline">{t.count}</span>}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div role="tablist" className={cn('flex gap-1 border-b border-outline-variant overflow-x-auto', className)}>
      {tabs.map((t) => {
        const on = t.key === active
        return (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={on}
            onClick={() => onChange(t.key)}
            className={cn(
              'relative inline-flex items-center gap-2 h-10 px-3 text-label-lg whitespace-nowrap transition-colors',
              on ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {t.icon && <Icon name={t.icon} size={18} filled={on} className={on ? 'text-primary' : undefined} />}
            {t.label}
            {t.count !== undefined && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-surface-container-highest text-label-md text-on-surface-variant tabular-nums inline-flex items-center justify-center">
                {t.count}
              </span>
            )}
            {on && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />}
          </button>
        )
      })}
    </div>
  )
}

/** Đồng bộ tab với query string (?tab=sync) để F5 / chia sẻ link giữ đúng tab */
export function useTabParam<K extends string>(keys: readonly K[], fallback: K, param = 'tab'): [K, (key: K) => void] {
  const [params, setParams] = useSearchParams()
  const raw = params.get(param)
  const active = (keys as readonly string[]).includes(raw ?? '') ? (raw as K) : fallback
  const setActive = useCallback(
    (key: K) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (key === fallback) next.delete(param)
          else next.set(param, key)
          return next
        },
        { replace: true },
      )
    },
    [setParams, fallback, param],
  )
  return [active, setActive]
}
