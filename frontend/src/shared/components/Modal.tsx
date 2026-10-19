import { ReactNode, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../utils/cn'
import { IconButton } from './Button'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  /** sm 400 · md 560 · lg 720 · xl 960 */
  size?: ModalSize
  /** Nút ở footer (căn phải: Huỷ → hành động chính) */
  footer?: ReactNode
  /** false khi đang submit / form đã sửa → không đóng bằng Esc hoặc bấm nền */
  dismissible?: boolean
  children?: ReactNode
  className?: string
}

const SIZE: Record<ModalSize, string> = {
  sm: 'sm:max-w-[400px]',
  md: 'sm:max-w-[560px]',
  lg: 'sm:max-w-[720px]',
  xl: 'sm:max-w-[960px]',
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Modal({ open, onClose, title, description, size = 'md', footer, dismissible = true, children, className }: ModalProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const dismissibleRef = useRef(dismissible)
  dismissibleRef.current = dismissible

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'

    // Focus phần tử đầu tiên trong modal (ưu tiên ô nhập)
    const panel = panelRef.current
    const firstInput = panel?.querySelector<HTMLElement>('input:not([disabled]), select, textarea')
    ;(firstInput || panel)?.focus()

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && dismissibleRef.current) {
        e.stopPropagation()
        onCloseRef.current()
      }
      // Giữ Tab trong modal
      if (e.key === 'Tab' && panel) {
        const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previouslyFocused?.focus?.()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-scrim/50 backdrop-blur-[2px] animate-fade-in" onClick={dismissible ? onClose : undefined} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'relative w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col outline-none',
          'bg-surface-raised border border-outline-variant shadow-pop',
          'rounded-t-xl sm:rounded-xl animate-slide-up sm:animate-scale-in',
          SIZE[size],
          className,
        )}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-outline-variant">
          <div className="min-w-0">
            <h2 id={titleId} className="text-headline-sm text-on-surface">
              {title}
            </h2>
            {description && <p className="text-body-sm text-on-surface-variant mt-0.5">{description}</p>}
          </div>
          <IconButton icon="close" label="Đóng" size="sm" onClick={onClose} disabled={!dismissible} className="-mr-1.5" />
        </div>
        <div className="overflow-y-auto p-5 flex-1">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3 border-t border-outline-variant">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  )
}
