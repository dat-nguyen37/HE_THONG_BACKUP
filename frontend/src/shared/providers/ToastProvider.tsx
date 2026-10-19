import { ReactNode, createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../components/Icon'
import { cn } from '../utils/cn'

type ToastTone = 'success' | 'error' | 'warning' | 'info'

interface ToastItem {
  id: number
  tone: ToastTone
  message: ReactNode
}

interface ToastApi {
  success: (message: ReactNode) => void
  error: (message: ReactNode) => void
  warning: (message: ReactNode) => void
  info: (message: ReactNode) => void
}

const ToastContext = createContext<ToastApi | null>(null)

const MAX_TOASTS = 3
const DURATION: Record<ToastTone, number> = { success: 4000, info: 4000, warning: 6000, error: 8000 }

const TONE: Record<ToastTone, { icon: string; className: string }> = {
  success: { icon: 'check_circle', className: 'border-l-success text-success' },
  error: { icon: 'error', className: 'border-l-error text-error' },
  warning: { icon: 'warning', className: 'border-l-warning text-warning' },
  info: { icon: 'info', className: 'border-l-info text-info' },
}

/** Báo kết quả mutation (DESIGN.md §7.7). Lỗi validate vẫn hiển thị tại field. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (tone: ToastTone, message: ReactNode) => {
      const id = nextId.current++
      setToasts((list) => [...list, { id, tone, message }].slice(-MAX_TOASTS))
      window.setTimeout(() => dismiss(id), DURATION[tone])
    },
    [dismiss],
  )

  const api = useMemo<ToastApi>(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      warning: (m) => push('warning', m),
      info: (m) => push('info', m),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div
          aria-live="polite"
          className="fixed z-[60] bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-[380px] flex flex-col gap-2 pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              role={t.tone === 'error' ? 'alert' : 'status'}
              className={cn(
                'pointer-events-auto flex items-start gap-2.5 rounded-md border border-outline-variant border-l-[3px]',
                'bg-surface-container-high shadow-xl shadow-black/40 px-3 py-2.5 animate-[toast-in_200ms_ease-out]',
                TONE[t.tone].className,
              )}
            >
              <Icon name={TONE[t.tone].icon} size={20} filled className="mt-px" />
              <div className="flex-1 text-body-md text-on-surface min-w-0 break-words">{t.message}</div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Đóng thông báo"
                className="text-outline hover:text-on-surface -mr-1"
              >
                <Icon name="close" size={18} />
              </button>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast phải dùng bên trong ToastProvider')
  return ctx
}

/** Lấy thông báo lỗi hiển thị được từ lỗi bất kỳ */
export function errorMessage(err: unknown, fallback = 'Đã có lỗi xảy ra'): string {
  if (err instanceof Error && err.message) return err.message
  if (typeof err === 'string' && err) return err
  return fallback
}
