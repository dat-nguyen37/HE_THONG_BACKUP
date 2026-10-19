import { ReactNode } from 'react'
import { StatusTone, TONE_CLASS, getStatusMeta } from '../constants/status'
import { cn } from '../utils/cn'
import Icon from './Icon'

export interface BadgeProps {
  tone?: StatusTone
  children: ReactNode
  /** Mặc định hiện chấm màu; truyền tên icon để thay ('spinner' = vòng xoay) */
  icon?: string
  className?: string
  title?: string
}

/** Badge theo tone — dùng khi nhãn không phải trạng thái chuẩn (vd. "Mới", số đếm). */
export function Badge({ tone = 'neutral', children, icon, className, title }: BadgeProps) {
  const c = TONE_CLASS[tone]
  return (
    <span
      title={title}
      className={cn('inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-label-md whitespace-nowrap', c.text, c.bg, className)}
    >
      {icon === 'spinner' ? (
        <span aria-hidden="true" className="spinner h-3 w-3" />
      ) : icon ? (
        <Icon name={icon} size={14} />
      ) : (
        <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', c.dot, tone === 'pending' && 'status-pulse')} />
      )}
      {children}
    </span>
  )
}

export interface StatusBadgeProps {
  status: string | null | undefined
  /** Ghi đè nhãn mặc định */
  label?: ReactNode
  className?: string
  title?: string
}

/** Badge trạng thái thống nhất toàn app — màu + nhãn lấy từ shared/constants/status.ts */
export default function StatusBadge({ status, label, className, title }: StatusBadgeProps) {
  const meta = getStatusMeta(status)
  return (
    <Badge tone={meta.tone} icon={meta.tone === 'running' ? 'spinner' : undefined} className={className} title={title}>
      {label ?? meta.label}
    </Badge>
  )
}

/** Chấm trạng thái nhỏ (danh sách dày, thẻ kết nối) — luôn kèm chữ ở cạnh hoặc title */
export function StatusDot({ status, className }: { status: string | null | undefined; className?: string }) {
  const meta = getStatusMeta(status)
  return (
    <span
      role="img"
      aria-label={meta.label}
      title={meta.label}
      className={cn('inline-block h-2 w-2 rounded-full shrink-0', TONE_CLASS[meta.tone].dot, meta.tone === 'running' && 'status-pulse', className)}
    />
  )
}
