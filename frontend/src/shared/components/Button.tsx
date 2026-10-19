import { ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '../utils/cn'
import Icon from './Icon'

/** Vòng xoay trong nút — CSS thuần, kế thừa màu chữ */
function ButtonSpinner({ size }: { size: number }) {
  return <span aria-hidden="true" className="spinner" style={{ width: size - 4, height: size - 4, margin: 2 }} />
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Tên icon Material Symbols đặt trước chữ */
  icon?: string
  /** Hiện spinner thay icon và khoá nút */
  loading?: boolean
  fullWidth?: boolean
}

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-container text-on-primary-container shadow-sm shadow-primary-container/30 hover:bg-primary-container/90 hover:shadow-md hover:shadow-primary-container/30',
  secondary:
    'bg-surface-raised text-on-surface border border-outline-variant shadow-card hover:bg-surface-container hover:border-outline/40',
  ghost: 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
  danger: 'bg-error-container text-on-error-container hover:bg-error-container/80',
}

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 gap-1.5 text-body-sm font-medium',
  md: 'h-9 px-4 gap-2 text-label-lg',
  lg: 'h-10 px-5 gap-2 text-label-lg',
}

export const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background'

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, loading = false, fullWidth, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  const iconSize = size === 'sm' ? 16 : 18
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-md whitespace-nowrap transition-all duration-150 active:scale-[0.97]',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        focusRing,
        VARIANT[variant],
        SIZE[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <ButtonSpinner size={iconSize} /> : icon && <Icon name={icon} size={iconSize} />}
      {children}
    </button>
  )
})

export default Button

/** Class của Button để áp cho <Link> (tránh lồng <button> trong <a>) */
export function buttonClass(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md', className?: string): string {
  return cn(
    'inline-flex items-center justify-center rounded-md whitespace-nowrap transition-all duration-150 active:scale-[0.97]',
    focusRing,
    VARIANT[variant],
    SIZE[size],
    className,
  )
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: string
  /** Bắt buộc — dùng cho aria-label và tooltip */
  label: string
  variant?: 'ghost' | 'secondary' | 'danger'
  size?: 'sm' | 'md'
  loading?: boolean
}

export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'md',
  loading,
  className,
  disabled,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-md transition-colors duration-150 shrink-0',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        focusRing,
        size === 'sm' ? 'h-8 w-8' : 'h-9 w-9',
        variant === 'ghost' && 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
        variant === 'secondary' && VARIANT.secondary,
        variant === 'danger' && 'text-error hover:bg-error/10',
        className,
      )}
      {...rest}
    >
      {loading ? <ButtonSpinner size={size === 'sm' ? 18 : 20} /> : <Icon name={icon} size={size === 'sm' ? 18 : 20} />}
    </button>
  )
}
