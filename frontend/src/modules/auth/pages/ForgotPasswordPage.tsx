import { useState, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../../../services/api'
import AuthLayout from '../../../shared/components/AuthLayout'
import Button from '../../../shared/components/Button'
import { Field, Input } from '../../../shared/components/Field'
import { ErrorState } from '../../../shared/components/States'
import { errorMessage } from '../../../shared/providers/ToastProvider'

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (submitting) return
    setError(null)
    setSubmitting(true)
    try {
      await authApi.forgotPassword({ email: email.trim() })
      navigate('/reset-password/success')
    } catch (err) {
      setError(errorMessage(err, 'Không gửi được yêu cầu'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Quên mật khẩu" description="Nhập email của tài khoản. Nếu email tồn tại, hệ thống sẽ gửi link đặt lại mật khẩu (hiệu lực 60 phút).">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Email">
          {(id) => <Input id={id} icon="mail" type="email" autoComplete="email" autoFocus value={email} disabled={submitting} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        {error && <ErrorState variant="inline" title={error} />}
        <Button variant="primary" size="lg" type="submit" fullWidth loading={submitting} disabled={!email.includes('@')}>
          Gửi link đặt lại
        </Button>
        <Link to="/login" className="text-center text-body-sm text-on-surface-variant hover:text-on-surface">
          ← Quay lại đăng nhập
        </Link>
      </form>
    </AuthLayout>
  )
}
