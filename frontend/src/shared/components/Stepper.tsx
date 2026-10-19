import { cn } from '../utils/cn'
import Icon from './Icon'

export interface Step {
  key: string
  label: string
  description?: string
}

export interface StepperProps {
  steps: readonly Step[]
  /** Index bước đang chạy; = steps.length khi đã xong tất cả */
  current: number
  /** Bước đang chạy bị lỗi / huỷ */
  failed?: boolean
  className?: string
}

/** Các giai đoạn của job (DESIGN.md §6 "Tiến trình job"): xong ✓, đang chạy (xoay), chờ */
export default function Stepper({ steps, current, failed, className }: StepperProps) {
  return (
    <ol className={cn('flex flex-col sm:flex-row gap-3 sm:gap-0', className)}>
      {steps.map((step, i) => {
        const done = i < current
        const active = i === current
        const state = done ? 'done' : active ? (failed ? 'failed' : 'active') : 'todo'
        return (
          <li key={step.key} className="flex sm:flex-col sm:flex-1 items-start gap-3 sm:gap-2 min-w-0" aria-current={active ? 'step' : undefined}>
            <div className="flex sm:w-full items-center">
              <span
                className={cn(
                  'h-7 w-7 shrink-0 rounded-full flex items-center justify-center border',
                  state === 'done' && 'bg-success/15 border-success/40 text-success',
                  state === 'active' && 'bg-primary/15 border-primary/50 text-primary',
                  state === 'failed' && 'bg-error/15 border-error/50 text-error',
                  state === 'todo' && 'border-outline-variant text-outline',
                )}
              >
                {state === 'done' ? (
                  <Icon name="check" size={16} />
                ) : state === 'active' ? (
                  <span aria-hidden="true" className="spinner h-3.5 w-3.5" />
                ) : state === 'failed' ? (
                  <Icon name="close" size={16} />
                ) : (
                  <span className="text-label-md tabular-nums">{i + 1}</span>
                )}
              </span>
              {i < steps.length - 1 && <span className={cn('hidden sm:block h-px flex-1 mx-2', done ? 'bg-success/40' : 'bg-outline-variant')} />}
            </div>
            <div className="min-w-0 sm:pr-3">
              <p className={cn('text-label-lg', state === 'todo' ? 'text-on-surface-variant' : 'text-on-surface')}>{step.label}</p>
              {step.description && <p className="text-body-sm text-outline">{step.description}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
