import { ReactNode, useEffect, useId, useState } from 'react'
import { cn } from '../utils/cn'

/*
 * Biểu đồ SVG nhẹ, không thêm thư viện (DECISIONS: tránh thư viện lớn).
 * Màu truyền vào là class Tailwind dạng text-* (SVG dùng currentColor) hoặc giá trị CSS.
 */

/** true sau frame đầu tiên — để CSS transition chạy từ 0 khi mount */
function useMounted() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])
  return mounted
}

export interface DonutSegment {
  key: string
  value: number
  /** Màu CSS, vd. 'rgb(var(--c-success))' */
  color: string
  label?: string
}

export interface DonutProps {
  segments: DonutSegment[]
  size?: number
  thickness?: number
  /** Nội dung giữa vòng (số lớn, nhãn) */
  children?: ReactNode
  className?: string
  /** Nhãn cho trình đọc màn hình */
  label: string
}

/** Vòng tròn chia phần, các phần chạy dần khi hiện */
export function Donut({ segments, size = 148, thickness = 14, children, className, label }: DonutProps) {
  const mounted = useMounted()
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0)
  const gap = total > 0 && segments.filter((s) => s.value > 0).length > 1 ? 3 : 0

  let offset = 0
  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--c-surface-container-high))" strokeWidth={thickness} />
        {total > 0 &&
          segments.map((s) => {
            if (s.value <= 0) return null
            const len = (s.value / total) * c
            const dash = Math.max(0, len - gap)
            const el = (
              <circle
                key={s.key}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={thickness}
                strokeLinecap={gap ? 'round' : 'butt'}
                strokeDasharray={`${mounted ? dash : 0} ${c}`}
                strokeDashoffset={-offset}
                style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(0.2, 0.7, 0.2, 1)' }}
              >
                <title>{`${s.label ?? s.key}: ${s.value}`}</title>
              </circle>
            )
            offset += len
            return el
          })}
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>}
    </div>
  )
}

export interface SparklineProps {
  values: number[]
  width?: number
  height?: number
  /** Màu CSS của nét + vùng tô */
  color?: string
  className?: string
}

/** Đường xu hướng nhỏ trong thẻ KPI */
export function Sparkline({ values, width = 120, height = 36, color = 'rgb(var(--c-primary-container))', className }: SparklineProps) {
  const gid = useId().replace(/:/g, '')
  if (values.length < 2) return null
  const max = Math.max(...values, 1)
  const step = width / (values.length - 1)
  const pts = values.map((v, i) => [i * step, height - 3 - (v / max) * (height - 6)] as const)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${width},${height} L0,${height} Z`
  const len = pts.reduce((s, [x, y], i) => (i ? s + Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) : 0), 0)

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={cn('overflow-visible', className)} aria-hidden="true">
      <defs>
        <linearGradient id={`sg${gid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#sg${gid})`} className="animate-fade-in" style={{ animationDuration: '0.9s' }} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len}
        style={{ animation: 'draw 1s cubic-bezier(0.2, 0.7, 0.2, 1) forwards' }}
      />
    </svg>
  )
}

export interface LegendItem {
  label: ReactNode
  color: string
  value?: ReactNode
}

export function Legend({ items, className }: { items: LegendItem[]; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5 text-body-sm', className)}>
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-1.5 text-on-surface-variant">
          <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: it.color }} aria-hidden="true" />
          {it.label}
          {it.value !== undefined && <span className="text-on-surface font-medium tabular-nums">{it.value}</span>}
        </li>
      ))}
    </ul>
  )
}
