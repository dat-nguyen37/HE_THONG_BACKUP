import { useState, FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { authApi } from '../../../services/api'
import AuthLayout from '../../../shared/components/AuthLayout'
import Button, { buttonClass } from '../../../shared/components/Button'
import { Field, PasswordInput } from '../../../shared/components/Field'
import { ErrorState } from '../../../shared/components/States'
import Icon from '../../../shared/components/Icon'
import { errorMessage } from '../../../shared/providers/ToastProvider'

/** Quy tắc giống backend (PasswordService.validateStrength) */
const RULES = [
  { test: (p: string) => p.length >= 8, label: 'Ít nhất 8 ký tự' },
  { test: (p: string) => /[A-Z]/.test(p), label: 'Có chữ hoa' },
  { test: (p: string) => /[a-z]/.test(p), label: 'Có chữ thường' },
  { test: (p: string) => /[0-9]/.test(p), label: 'Có chữ số' },
]

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const rulesOk = RULES.every((r) => r.test(password))
  const matches = password === confirm

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (submitting || !rulesOk || !matches) return
    setError(null)
    setSubmitting(true)
    try {
      await authApi.resetPassword({ token, password })
      setDone(true)
    } catch (err) {
      setError(errorMessage(err, 'Không đặt lại được mật khẩu'))
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return (
      <AuthLayout title="Link không hợp lệ" description="Link đặt lại mật khẩu thiếu mã xác nhận. Hãy mở lại link trong email hoặc gửi yêu cầu mới.">
        <Link to="/forgot-password" className={buttonClass('primary', 'lg', 'w-full')}>
          Gửi yêu cầu mới
        </Link>
      </AuthLayout>
    )
  }

  if (done) {
    return (
      <AuthLayout>
        <div className="flex flex-col items-center text-center gap-3">
          <span className="h-12 w-12 rounded-full bg-success/15 text-success flex items-center justify-center">
            <Icon name="check_circle" size={26} filled />
          </span>
          <h1 className="text-headline-md text-on-surface">Đã đặt lại mật khẩu</h1>
          <p className="text-body-md text-on-surface-variant">Mọi phiên đăng nhập cũ đã bị đăng xuất. Đăng nhập lại bằng mật khẩu mới.</p>
        </div>
        <Link to="/login" className={buttonClass('primary', 'lg', 'w-full')}>
          Đăng nhập
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Đặt mật khẩu mới">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Mật khẩu mới">
          {(id) => <PasswordInput id={id} autoComplete="new-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <ul className="grid grid-cols-2 gap-1.5 text-body-sm -mt-2">
          {RULES.map((r) => {
            const ok = r.test(password)
            return (
              <li key={r.label} className={ok ? 'flex items-center gap-1.5 text-success' : 'flex items-center gap-1.5 text-on-surface-variant'}>
                <Icon name={ok ? 'check_circle' : 'radio_button_unchecked'} size={16} />
                {r.label}
              </li>
            )
          })}
        </ul>
        <Field label="Nhập lại mật khẩu" error={confirm && !matches ? 'Mật khẩu nhập lại không khớp' : null}>
          {(id) => <PasswordInput id={id} autoComplete="new-password" value={confirm} invalid={!!confirm && !matches} onChange={(e) => setConfirm(e.target.value)} />}
        </Field>
        {error && <ErrorState variant="inline" title={error} />}
        <Button variant="primary" size="lg" type="submit" fullWidth loading={submitting} disabled={!rulesOk || !matches}>
          Đặt lại mật khẩu
        </Button>
        <Link to="/login" className="text-center text-body-sm text-on-surface-variant hover:text-on-surface">
          ← Quay lại đăng nhập
        </Link>
      </form>
    </AuthLayout>
  )
}
