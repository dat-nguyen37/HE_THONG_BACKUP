import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../utils/cn'
import Icon from './Icon'

export interface PageHeaderProps {
  /** Tiêu đề đã nằm ở header layout → ở đây thường chỉ cần mô tả + hành động */
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  /** Nút quay lại cho trang chi tiết */
  back?: { to: string; label: string }
  className?: string
}

export default function PageHeader({ title, description, actions, back, className }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {back && (
        <Link
          to={back.to}
          className="inline-flex items-center gap-1 self-start text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <Icon name="arrow_back" size={16} />
          {back.label}
        </Link>
      )}
      {(title || description || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex flex-col gap-1">
            {title && <h2 className="text-headline-md text-on-surface">{title}</h2>}
            {description && <p className="text-body-md text-on-surface-variant max-w-2xl">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
    </div>
  )
}
