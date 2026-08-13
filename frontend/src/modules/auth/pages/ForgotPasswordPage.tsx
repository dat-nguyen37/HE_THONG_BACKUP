import { useState, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi, ApiError } from '../../../services/api'
import AuthLayout from '../../../shared/components/AuthLayout'

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isSubmitting) return

    setError(null)
    setIsSubmitting(true)

    try {
      await authApi.forgotPassword({ email })
      navigate('/reset-password/success')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to send reset link'
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div className="glass-panel p-8 rounded-xl shadow-2xl">
        <div className="mb-8 text-center">
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">Forgot Password?</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Enter your email address and we'll send you a link to reset your password.
          </p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="font-label-md text-label-md text-on-surface-variant block" htmlFor="email">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[18px]">
                mail
              </span>
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 pl-10 pr-4 bg-surface-container border border-outline-variant rounded text-on-surface font-body-md transition-all focus:border-primary"
                disabled={isSubmitting}
              />
            </div>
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

          <button
            type="submit"
            disabled={isSubmitting || !email}
            className="btn-primary w-full h-10 font-label-md text-label-md rounded font-bold flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <svg className="spinner" viewBox="0 0 50 50">
                  <circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" />
                </svg>
                Sending...
              </>
            ) : (
              <>
                Send Reset Link
                <span className="material-symbols-outlined text-[18px]">send</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link className="font-label-md text-label-md text-primary hover:underline transition-all" to="/login">
            Back to Sign In
          </Link>
        </div>
      </div>
    </AuthLayout>
  )
}
