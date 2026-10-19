import { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../utils/cn'
import Icon from './Icon'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Bỏ padding (bảng, danh sách sát mép) */
  flush?: boolean
  /** Card bấm được → hover */
  interactive?: boolean
}

export default function Card({ flush, interactive, className, children, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'bg-surface-container-low border border-outline-variant rounded-lg shadow-card min-w-0',
        !flush && 'p-5',
        interactive && 'transition-all duration-200 cursor-pointer hover:shadow-card-hover hover:-translate-y-0.5 hover:border-outline/30',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

export interface CardHeaderProps {
  title: ReactNode
  description?: ReactNode
  icon?: string
  actions?: ReactNode
  className?: string
}

export function CardHeader({ title, description, icon, actions, className }: CardHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="flex items-start gap-2.5 min-w-[min(100%,12rem)] flex-1">
        {icon && (
          <span className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Icon name={icon} size={18} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-headline-sm text-on-surface">{title}</h3>
          {description && <p className="text-body-sm text-on-surface-variant mt-0.5">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

/** Cặp nhãn/giá trị trong lưới thông tin ở trang chi tiết */
export function InfoItem({ label, children, mono, className }: { label: ReactNode; children: ReactNode; mono?: boolean; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1 min-w-0', className)}>
      <dt className="text-label-md text-on-surface-variant">{label}</dt>
      <dd className={cn('text-body-md text-on-surface break-words', mono && 'font-mono text-body-sm')}>{children}</dd>
    </div>
  )
}
