import { useState, FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { authApi, ApiError } from '../../../services/api'
import AuthLayout from '../../../shared/components/AuthLayout'

function getPasswordStrength(password: string): { label: string; color: string; width: string } {
  if (password.length === 0) return { label: '', color: 'bg-surface-container-highest', width: 'w-0' }
  if (password.length < 6) return { label: 'Weak', color: 'bg-[#ef4444]', width: 'w-1/4' }
  if (password.length < 10) return { label: 'Fair', color: 'bg-[#f59e0b]', width: 'w-1/2' }
  if (password.length < 14 || !/[!@#$%^&*(),.?":{}|<>]/.test(password))
    return { label: 'Good', color: 'bg-[#3b82f6]', width: 'w-3/4' }
  return { label: 'Strong', color: 'bg-[#22c55e]', width: 'w-full' }
}

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const strength = getPasswordStrength(newPassword)
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isSubmitting) return

    setError(null)

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setIsSubmitting(true)

    try {
      await authApi.resetPassword({ token, password: newPassword })
      setSuccess(true)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to reset password'
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (success) {
    return (
      <AuthLayout>
        <div className="glass-panel p-8 rounded-xl shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-[#22c55e15] rounded-full flex items-center justify-center mb-8 success-glow border border-[#22c55e30]">
              <span
                className="material-symbols-outlined text-[#22c55e] !text-5xl"
                style={{ fontVariationSettings: "'FILL' 1, 'wght' 600" }}
              >
                check_circle
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-[#22c55e] mb-4">Password Reset!</h1>
            <p className="text-on-surface-variant font-body-md mb-8">
              Your password has been successfully reset. You can now sign in with your new password.
            </p>
            <Link
              className="w-full bg-primary text-on-primary font-label-md h-10 flex items-center justify-center rounded hover:opacity-90 transition-all active:scale-95"
              to="/login"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <div className="glass-panel p-8 rounded-xl shadow-2xl">
        <div className="mb-8 text-center">
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">Set new password</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Update your security credentials for recovery.
          </p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          {/* New Password */}
          <div className="space-y-2">
            <label className="font-label-md text-label-md text-on-surface-variant block px-1" htmlFor="new_password">
              New Password
            </label>
            <div className="relative">
              <input
                id="new_password"
                type={showNewPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-10 bg-surface-container border border-outline-variant rounded px-4 pr-10 text-on-surface font-body-md transition-all focus:border-primary"
                disabled={isSubmitting}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showNewPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Strength Indicator */}
          {newPassword.length > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Password strength</span>
                <span className={`font-label-sm text-label-sm ${
                  strength.label === 'Strong' ? 'text-[#22c55e]' :
                  strength.label === 'Good' ? 'text-[#3b82f6]' :
                  strength.label === 'Fair' ? 'text-[#f59e0b]' :
                  'text-[#ef4444]'
                }`}>
                  {strength.label}
                </span>
              </div>
              <div className="w-full h-1 bg-surface-container-highest rounded-full overflow-hidden">
                <div className={`h-full ${strength.color} ${strength.width} transition-all duration-500 ease-out rounded-full`} />
              </div>
            </div>
          )}

          {/* Confirm Password */}
          <div className="space-y-2">
            <label className="font-label-md text-label-md text-on-surface-variant block px-1" htmlFor="confirm_password">
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirm_password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`w-full h-10 bg-surface-container border rounded px-4 pr-10 text-on-surface font-body-md transition-all ${
                  confirmPassword.length > 0 && !passwordsMatch
                    ? 'border-[#ef4444]'
                    : 'border-outline-variant focus:border-primary'
                }`}
                disabled={isSubmitting}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showConfirmPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {confirmPassword.length > 0 && !passwordsMatch && (
              <p className="text-[#ef4444] font-label-sm text-label-sm px-1">Passwords do not match</p>
            )}
          </div>

          {error && (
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

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting || !newPassword || !confirmPassword || !passwordsMatch}
              className="btn-primary w-full h-10 font-label-md text-label-md font-bold rounded flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <svg className="spinner" viewBox="0 0 50 50">
                    <circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" />
                  </svg>
                  Resetting...
                </>
              ) : (
                <>
                  Reset Password
                  <span className="material-symbols-outlined text-[18px]">lock_reset</span>
                </>
              )}
            </button>
          </div>

          <div className="text-center">
            <Link className="font-label-md text-label-md text-primary hover:underline transition-all" to="/login">
              Back to Sign In
            </Link>
          </div>
        </form>
      </div>

      {/* Security Notice */}
      <div className="mt-6 flex items-start gap-4 p-4 rounded-lg bg-surface-container-low border border-outline-variant">
        <span className="material-symbols-outlined text-primary">security</span>
        <div>
          <p className="font-label-md text-label-md text-on-surface font-semibold mb-1">Security Recommendation</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
            Avoid using common words and ensure your new password is at least 12 characters long with symbols.
          </p>
        </div>
      </div>
    </AuthLayout>
  )
}
