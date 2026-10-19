import { useState, FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../contexts/AuthContext'
import AuthLayout from '../../../shared/components/AuthLayout'
import TwoFactorVerify from '../components/TwoFactorVerify'
import Button from '../../../shared/components/Button'
import { Checkbox, Field, Input, PasswordInput } from '../../../shared/components/Field'
import { ErrorState } from '../../../shared/components/States'
import Icon from '../../../shared/components/Icon'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, completeTwoFactorLogin, error, clearError, sessionExpired, clearSessionExpired, isAuthenticated, isLoading } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [shake, setShake] = useState(false)
  const [requires2fa, setRequires2fa] = useState(false)
  const [tempToken, setTempToken] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isSubmitting) return
    clearError()
    setIsSubmitting(true)
    try {
      const result = await login(username, password, rememberMe)
      if (result && (result as any).requires2fa) {
        setTempToken((result as any).tempToken)
        setRequires2fa(true)
      } else {
        navigate('/dashboard')
      }
    } catch {
      setShake(true)
      window.setTimeout(() => setShake(false), 400)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Đã đăng nhập (mở lại /login hoặc phiên được ghi nhớ) → vào thẳng dashboard
  if (!isLoading && isAuthenticated && !requires2fa) {
    return <Navigate to="/dashboard" replace />
  }

  if (requires2fa) {
    return (
      <AuthLayout title="Xác thực hai lớp" description="Nhập mã 6 số từ ứng dụng Authenticator.">
        <TwoFactorVerify
          tempToken={tempToken}
          onSuccess={(result) => {
            completeTwoFactorLogin(result, rememberMe)
            navigate('/dashboard')
          }}
          onBack={() => {
            setRequires2fa(false)
            setTempToken('')
            clearError()
          }}
        />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Đăng nhập" description="Dùng tài khoản quản trị InfraHub.">
      {sessionExpired && (
        <div role="status" className="flex items-start gap-2.5 rounded-md border border-warning/30 bg-warning/10 px-3 py-2.5">
          <Icon name="schedule" size={20} className="text-warning mt-px" />
          <div className="flex-1 text-body-md">
            <p className="text-on-surface">Phiên đăng nhập đã hết hạn</p>
            <p className="text-body-sm text-on-surface-variant">Vui lòng đăng nhập lại để tiếp tục.</p>
          </div>
          <button type="button" onClick={clearSessionExpired} aria-label="Đóng" className="text-outline hover:text-on-surface">
            <Icon name="close" size={18} />
          </button>
        </div>
      )}

      <form className={shake ? 'flex flex-col gap-4 animate-shake' : 'flex flex-col gap-4'} onSubmit={handleSubmit}>
        <Field label="Tên đăng nhập">
          {(id) => (
            <Input
              id={id}
              icon="person"
              autoComplete="username"
              autoFocus
              value={username}
              invalid={!!error}
              disabled={isSubmitting}
              onChange={(e) => setUsername(e.target.value)}
            />
          )}
        </Field>
        <Field
          label={
            <span className="flex items-center justify-between">
              Mật khẩu
              <Link to="/forgot-password" className="text-body-sm text-primary hover:underline">
                Quên mật khẩu?
              </Link>
            </span>
          }
        >
          {(id) => (
            <PasswordInput
              id={id}
              autoComplete="current-password"
              value={password}
              invalid={!!error}
              disabled={isSubmitting}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Field>
        <Checkbox
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          disabled={isSubmitting}
          label="Ghi nhớ đăng nhập"
          description="Giữ phiên 30 ngày trên trình duyệt này. Không dùng trên máy dùng chung."
        />
        {error && <ErrorState variant="inline" title={error} />}
        <Button variant="primary" size="lg" type="submit" fullWidth loading={isSubmitting} disabled={!username || !password} icon="login">
          Đăng nhập
        </Button>
      </form>
    </AuthLayout>
  )
}
