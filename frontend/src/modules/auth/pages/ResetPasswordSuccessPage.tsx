import { Link } from 'react-router-dom'
import AuthLayout from '../../../shared/components/AuthLayout'

export default function ResetPasswordSuccessPage() {
  return (
    <AuthLayout>
      <div className="bg-surface-container border border-outline-variant p-8 md:p-10 rounded-lg shadow-2xl relative overflow-hidden">
        {/* Subtle Background Element */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/5 rounded-full blur-3xl" />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Success Icon */}
          <div className="w-20 h-20 bg-[#22c55e15] rounded-full flex items-center justify-center mb-8 success-glow border border-[#22c55e30]">
            <span
              className="material-symbols-outlined text-[#22c55e] !text-5xl"
              style={{ fontVariationSettings: "'FILL' 1, 'wght' 600" }}
            >
              check_circle
            </span>
          </div>

          {/* Success Message */}
          <h1 className="font-headline-lg text-headline-lg text-[#22c55e] mb-4">Reset link sent!</h1>
          <p className="text-on-surface-variant font-body-md mb-8 max-w-[280px]">
            Check your email for instructions on how to securely reset your password.
          </p>

          {/* Status Detail Card */}
          <div className="w-full bg-surface-container-low border border-outline-variant rounded p-4 mb-10 text-left flex items-start gap-3">
            <span className="material-symbols-outlined text-primary text-body-md">info</span>
            <div>
              <p className="font-label-md text-on-surface">Didn't receive the email?</p>
              <p className="font-label-sm text-on-surface-variant mt-1">
                Please check your spam folder or wait a few minutes before trying again.
              </p>
            </div>
          </div>

          {/* Primary Action */}
          <Link
            className="w-full bg-primary text-on-primary font-label-md h-10 flex items-center justify-center rounded hover:opacity-90 transition-all active:scale-95 mb-6"
            to="/login"
          >
            Back to login
          </Link>

          {/* Secondary Support */}
          <button className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-2 group">
            <span className="font-label-md">Resend email</span>
            <span className="material-symbols-outlined text-body-sm group-hover:translate-x-1 transition-transform">
              arrow_forward
            </span>
          </button>
        </div>
      </div>

      {/* Contextual Branding */}
      <div className="mt-12 opacity-50 flex justify-center">
        <div className="grid grid-cols-3 gap-8">
          <div className="flex flex-col items-center gap-2">
            <span className="material-symbols-outlined !text-xl">encrypted</span>
            <span className="text-[10px] uppercase tracking-widest font-bold">Encrypted</span>
          </div>
          <div className="flex flex-col items-center gap-2 border-x border-outline-variant px-8">
            <span className="material-symbols-outlined !text-xl">verified_user</span>
            <span className="text-[10px] uppercase tracking-widest font-bold">Secure</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <span className="material-symbols-outlined !text-xl">monitoring</span>
            <span className="text-[10px] uppercase tracking-widest font-bold">Logged</span>
          </div>
        </div>
      </div>
    </AuthLayout>
  )
}
