import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, forwardRef, useId, useState } from 'react'
import { cn } from '../utils/cn'
import Icon from './Icon'

const controlBase =
  'w-full rounded-md bg-surface-container-lowest border text-body-md text-on-surface placeholder:text-outline ' +
  'transition-colors duration-150 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ' +
  'disabled:opacity-60 disabled:cursor-not-allowed'

function controlClass(invalid?: boolean, mono?: boolean, extra?: string) {
  return cn(controlBase, invalid ? 'border-error focus:border-error focus:ring-error/20' : 'border-outline-variant', mono && 'font-mono text-body-sm', extra)
}

export interface FieldProps {
  label?: ReactNode
  required?: boolean
  hint?: ReactNode
  error?: string | null
  /** id của control; mặc định tự sinh và truyền qua render-prop */
  htmlFor?: string
  className?: string
  children: ReactNode | ((id: string) => ReactNode)
}

/** Nhãn + control + helper/lỗi. Children có thể là hàm nhận id để gắn vào control. */
export function Field({ label, required, hint, error, htmlFor, className, children }: FieldProps) {
  const autoId = useId()
  const id = htmlFor || autoId
  return (
    <div className={cn('flex flex-col gap-1.5 min-w-0', className)}>
      {label && (
        <label htmlFor={id} className="text-label-md text-on-surface-variant">
          {label}
          {required && <span className="text-error ml-0.5">*</span>}
        </label>
      )}
      {typeof children === 'function' ? children(id) : children}
      {error ? (
        <p className="text-body-sm text-error flex items-center gap-1">
          <Icon name="error" size={16} />
          {error}
        </p>
      ) : (
        hint && <p className="text-body-sm text-outline">{hint}</p>
      )}
    </div>
  )
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
  /** Font mono cho đường dẫn, cron, endpoint */
  mono?: boolean
  /** Icon đặt bên trái */
  icon?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, mono, icon, className, ...rest },
  ref,
) {
  if (!icon) {
    return <input ref={ref} aria-invalid={invalid || undefined} className={controlClass(invalid, mono, cn('h-9 px-3', className))} {...rest} />
  }
  return (
    <div className="relative">
      <Icon name={icon} size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
      <input ref={ref} aria-invalid={invalid || undefined} className={controlClass(invalid, mono, cn('h-9 pl-9 pr-3', className))} {...rest} />
    </div>
  )
})

/** Ô bí mật có nút hiện/ẩn. Khi sửa: để trống = giữ giá trị cũ (placeholder "•••••• (không đổi)"). */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'icon'>>(function PasswordInput(
  { invalid, mono, className, ...rest },
  ref,
) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input
        ref={ref}
        type={visible ? 'text' : 'password'}
        aria-invalid={invalid || undefined}
        className={controlClass(invalid, mono, cn('h-9 pl-3 pr-10', className))}
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ẩn' : 'Hiện'}
        title={visible ? 'Ẩn' : 'Hiện'}
        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-8 inline-flex items-center justify-center rounded text-outline hover:text-on-surface"
      >
        <Icon name={visible ? 'visibility_off' : 'visibility'} size={18} />
      </button>
    </div>
  )
})

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ invalid, className, children, ...rest }, ref) {
  return (
    <div className="relative">
      <select
        ref={ref}
        aria-invalid={invalid || undefined}
        className={controlClass(invalid, false, cn('h-9 pl-3 pr-9 appearance-none cursor-pointer', className))}
        {...rest}
      >
        {children}
      </select>
      <Icon name="expand_more" size={18} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
    </div>
  )
})

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
  mono?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ invalid, mono, className, ...rest }, ref) {
  return <textarea ref={ref} aria-invalid={invalid || undefined} className={controlClass(invalid, mono, cn('px-3 py-2 min-h-[80px]', className))} {...rest} />
})

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
  description?: ReactNode
}

export function Checkbox({ label, description, className, id, ...rest }: CheckboxProps) {
  const autoId = useId()
  const cid = id || autoId
  return (
    <label htmlFor={cid} className={cn('flex items-start gap-2.5 cursor-pointer select-none', rest.disabled && 'opacity-60 cursor-not-allowed', className)}>
      <input
        id={cid}
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded-sm border-outline-variant bg-surface-container-lowest accent-[rgb(var(--c-primary-container))] cursor-pointer"
        {...rest}
      />
      <span className="flex flex-col">
        <span className="text-body-md text-on-surface">{label}</span>
        {description && <span className="text-body-sm text-on-surface-variant">{description}</span>}
      </span>
    </label>
  )
}

export interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: ReactNode
  description?: ReactNode
  disabled?: boolean
  /** Tô màu lỗi khi bật (thao tác có rủi ro, vd. xoá file nguồn) */
  danger?: boolean
  id?: string
  /** Chỉ dùng khi không có label hiển thị */
  ariaLabel?: string
}

export function Switch({ checked, onChange, label, description, disabled, danger, id, ariaLabel }: SwitchProps) {
  const autoId = useId()
  const sid = id || autoId
  const control = (
    <button
      id={sid}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ? undefined : ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? (danger ? 'bg-error' : 'bg-primary-container') : 'bg-surface-container-highest border border-outline-variant',
      )}
    >
      <span className={cn('inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-150', checked ? 'translate-x-[18px]' : 'translate-x-[3px]')} />
    </button>
  )
  if (!label) return control
  return (
    <div className="flex items-start gap-3">
      <div className="pt-0.5">{control}</div>
      <label htmlFor={sid} className="flex flex-col cursor-pointer select-none">
        <span className="text-body-md text-on-surface">{label}</span>
        {description && <span className="text-body-sm text-on-surface-variant">{description}</span>}
      </label>
    </div>
  )
}
