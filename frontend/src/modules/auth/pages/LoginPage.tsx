import { useState, FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../contexts/AuthContext'
import AuthLayout from '../../../shared/components/AuthLayout'
import TwoFactorVerify from '../components/TwoFactorVerify'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, completeTwoFactorLogin, error, clearError, sessionExpired, clearSessionExpired, isAuthenticated, isLoading } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [shakeError, setShakeError] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)

  // 2FA state
  const [requires2fa, setRequires2fa] = useState(false)
  const [tempToken, setTempToken] = useState('')

  const hasError = !!error

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isSubmitting) return

    clearError()
    setIsSubmitting(true)

    try {
      const result = await login(username, password, rememberMe)

      // Check if 2FA is required
      if (result && (result as any).requires2fa) {
        setTempToken((result as any).tempToken)
        setRequires2fa(true)
      } else {
        navigate('/dashboard')
      }
    } catch {
      setShakeError(true)
      setTimeout(() => setShakeError(false), 400)
    } finally {
      setIsSubmitting(false)
    }
  }

  function handle2faSuccess(result: any) {
    // Complete 2FA login - save tokens and set user in AuthContext
    completeTwoFactorLogin(result, rememberMe)
    navigate('/dashboard')
  }

  function handle2faBack() {
    setRequires2fa(false)
    setTempToken('')
    clearError()
  }

  // Đã đăng nhập (vd. mở lại /login hoặc phiên được ghi nhớ) → vào thẳng dashboard
  if (!isLoading && isAuthenticated && !requires2fa) {
    return <Navigate to="/dashboard" replace />
  }

  // Show 2FA verification form
  if (requires2fa) {
    return (
      <AuthLayout variant="branded">
        <div className="glass-panel p-8 rounded-xl shadow-2xl relative overflow-hidden">
          {/* Top Accent Line */}
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-primary/50 to-transparent" />

          <TwoFactorVerify
            tempToken={tempToken}
            onSuccess={handle2faSuccess}
            onBack={handle2faBack}
          />
        </div>
      </AuthLayout>
    )
  }

  // Show normal login form
  return (
    <AuthLayout variant="branded">
      <div className={`glass-panel p-8 rounded-xl shadow-2xl relative overflow-hidden ${shakeError ? 'animate-shake' : ''}`}>
        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-primary/50 to-transparent" />

        <div className="mb-8">
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">System Login</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Enter your administrator credentials to access the backup vault.
          </p>
        </div>

        {/* Session Expired Notification */}
        {sessionExpired && (
          <div className="mb-6 p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-start gap-3">
            <span className="material-symbols-outlined text-yellow-500 mt-0.5">warning</span>
            <div className="flex-1">
              <p className="text-yellow-500 font-medium text-sm">Phiên đăng nhập đã hết hạn</p>
              <p className="text-on-surface-variant text-xs mt-1">Vui lòng đăng nhập lại để tiếp tục.</p>
            </div>
            <button
              onClick={clearSessionExpired}
              className="material-symbols-outlined text-on-surface-variant hover:text-on-surface text-[18px]"
            >
              close
            </button>
          </div>
        )}

        <form className="space-y-6" onSubmit={handleSubmit}>
          {/* Username */}
          <div className="space-y-2">
            <label className="font-label-md text-label-md text-on-surface-variant block" htmlFor="username">
              Username
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[18px]">
                person
              </span>
              <input
                id="username"
                type="text"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`w-full h-10 pl-10 pr-4 bg-surface-container border rounded text-on-surface font-body-md transition-all ${
                  hasError ? 'input-error border-[#ef4444]' : 'border-outline-variant focus:border-primary'
                }`}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="font-label-md text-label-md text-on-surface-variant" htmlFor="password">
                Password
              </label>
              <Link className="text-primary text-[13px] hover:underline transition-all" to="/forgot-password">
                Forgot?
              </Link>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[18px]">
                lock
              </span>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full h-10 pl-10 pr-10 bg-surface-container border rounded text-on-surface font-body-md transition-all ${
                  hasError ? 'input-error border-[#ef4444]' : 'border-outline-variant focus:border-primary'
                }`}
                disabled={isSubmitting}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[18px] hover:text-on-surface transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'visibility_off' : 'visibility'}
              </button>
            </div>
          </div>

          {/* Remember me */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={isSubmitting}
              className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
            />
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Ghi nhớ đăng nhập (30 ngày)
            </span>
          </label>

          {/* Error Message */}
          {hasError && (
            <div className="flex items-center gap-2 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20">
              <span
                className="material-symbols-outlined text-[#ef4444] text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                error
              </span>
              <span className="font-label-md text-label-md text-[#ef4444]">{error}</span>
            </div>
          )}

          {/* Sign In Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting || !username || !password}
              className="btn-primary w-full h-10 font-label-md text-label-md rounded font-bold flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <svg className="spinner" viewBox="0 0 50 50">
                    <circle className="path" cx="25" cy="25" fill="none" r="20" strokeWidth="5" />
                  </svg>
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <span className="material-symbols-outlined text-[18px]">login</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <p className="mt-8 text-center font-label-sm text-label-sm text-on-surface-variant">
        Protected by military-grade encryption.{' '}
        <a className="text-primary hover:underline" href="#">Compliance Center</a>
      </p>
    </AuthLayout>
  )
}
