import { cn } from '../utils/cn'

export interface IconProps {
  name: string
  /** px — 16 trong badge/nút nhỏ, 20 mặc định, 24 tiêu đề, 40–48 empty state */
  size?: number
  filled?: boolean
  spin?: boolean
  className?: string
}

/** Material Symbols Outlined. Icon trang trí → aria-hidden; ý nghĩa phải có chữ đi kèm. */
export default function Icon({ name, size = 20, filled = false, spin = false, className }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('material-symbols-outlined select-none leading-none', spin && 'animate-spin', className)}
      style={{
        fontSize: size,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' ${Math.min(Math.max(size, 20), 48)}`,
      }}
    >
      {name}
    </span>
  )
}
