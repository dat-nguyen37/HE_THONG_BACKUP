import { getDbTypeConfig } from '../types'
import { cn } from '../utils/cn'

/** Ô màu nhỏ + tên loại CSDL. Màu chỉ để nhận diện nhanh, luôn kèm chữ. */
export default function DbTypeTag({ type, showLabel = true, className }: { type: string; showLabel?: boolean; className?: string }) {
  const cfg = getDbTypeConfig(type)
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-body-sm text-on-surface-variant whitespace-nowrap', className)} title={cfg.label}>
      <span className="h-2 w-2 rounded-sm shrink-0" style={{ backgroundColor: cfg.color }} aria-hidden="true" />
      {showLabel && cfg.label}
    </span>
  )
}
