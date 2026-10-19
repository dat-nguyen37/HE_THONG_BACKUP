import { ReactNode, createContext, useCallback, useContext, useRef, useState } from 'react'
import Modal from '../components/Modal'
import Button from '../components/Button'
import { Field, Input } from '../components/Field'
import Icon from '../components/Icon'

export interface ConfirmOptions {
  title: ReactNode
  /** Nêu rõ đối tượng + hậu quả */
  message?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** danger: xoá, huỷ job, restore… (mặc định) · primary: thao tác bình thường */
  tone?: 'danger' | 'primary'
  /** Rủi ro cao: bắt gõ lại chuỗi này (vd. tên DB) mới mở khoá nút */
  typeToConfirm?: string
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn | null>(null)

/**
 * Thay window.confirm() (DESIGN.md §7.6):
 *   const confirm = useConfirm()
 *   if (!(await confirm({ title: 'Xoá kết nối?', message: '...' }))) return
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const [typed, setTyped] = useState('')
  const resolverRef = useRef<((value: boolean) => void) | null>(null)

  const confirm = useCallback<ConfirmFn>((opts) => {
    // Hộp thoại cũ chưa trả lời → coi như huỷ
    resolverRef.current?.(false)
    setTyped('')
    setOptions(opts)
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve
    })
  }, [])

  function close(result: boolean) {
    resolverRef.current?.(result)
    resolverRef.current = null
    setOptions(null)
  }

  const tone = options?.tone ?? 'danger'
  const locked = !!options?.typeToConfirm && typed.trim() !== options.typeToConfirm

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={!!options}
        onClose={() => close(false)}
        size="sm"
        title={
          <span className="flex items-center gap-2">
            {tone === 'danger' && <Icon name="warning" size={20} className="text-error" />}
            {options?.title}
          </span>
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => close(false)}>
              {options?.cancelLabel ?? 'Huỷ'}
            </Button>
            <Button variant={tone === 'danger' ? 'danger' : 'primary'} disabled={locked} onClick={() => close(true)}>
              {options?.confirmLabel ?? 'Xác nhận'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {options?.message && <div className="text-body-md text-on-surface-variant">{options.message}</div>}
          {options?.typeToConfirm && (
            <Field
              label={
                <>
                  Gõ <span className="font-mono text-on-surface">{options.typeToConfirm}</span> để xác nhận
                </>
              }
            >
              {(id) => (
                <Input
                  id={id}
                  mono
                  autoComplete="off"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !locked) close(true)
                  }}
                />
              )}
            </Field>
          )}
        </div>
      </Modal>
    </ConfirmContext.Provider>
  )
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm phải dùng bên trong ConfirmProvider')
  return ctx
}
