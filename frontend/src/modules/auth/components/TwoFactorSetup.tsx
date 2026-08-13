import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { twoFactorApi } from '../../../services/twoFactorApi'
import type { TwoFactorSetupResponse } from '../../../shared/types'
import { ApiError } from '../../../services/api'
import BackupCodes from './BackupCodes'

interface TwoFactorSetupProps {
  onSuccess: () => void
  onCancel: () => void
}

export default function TwoFactorSetup({ onSuccess, onCancel }: TwoFactorSetupProps) {
  const [step, setStep] = useState<'setup' | 'verify' | 'backupcodes'>('setup')
  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null)
  const [code, setCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSetup() {
    setIsLoading(true)
    setError(null)
    try {
      const data = await twoFactorApi.setup()
      setSetupData(data)
      setStep('verify')
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleVerify() {
    if (!code || code.length !== 6) return
    setIsLoading(true)
    setError(null)
    try {
      await twoFactorApi.verify(code)
      setStep('backupcodes')
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  function handleBackupCodesSaved() {
    onSuccess()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Step 1: Initial Setup */}
        {step === 'setup' && (
          <>
            <div className="flex items-center gap-3 mb-4">
              <span className="material-symbols-outlined text-primary text-[28px]">security</span>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Enable Two-Factor Authentication</h2>
            </div>

            <p className="text-on-surface-variant text-sm mb-6">
              Add an extra layer of security to your account by enabling two-factor authentication.
            </p>

            {error && (
              <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={onCancel}
                className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSetup}
                disabled={isLoading}
                className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-label-md active:scale-95 transition-all disabled:opacity-50"
              >
                {isLoading ? 'Setting up...' : 'Continue'}
              </button>
            </div>
          </>
        )}

        {/* Step 2: Verify Code */}
        {step === 'verify' && setupData && (
          <>
            <div className="flex items-center gap-3 mb-4">
              <span className="material-symbols-outlined text-primary text-[28px]">qr_code_scanner</span>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Scan QR Code</h2>
            </div>

            <p className="text-on-surface-variant text-sm mb-4">
              Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
            </p>

            {/* QR Code */}
            <div className="flex justify-center mb-4">
              <div className="bg-white p-4 rounded-lg">
                <QRCodeSVG value={setupData.qrCodeUrl} size={200} />
              </div>
            </div>

            {/* Manual entry */}
            <div className="mb-4">
              <p className="text-on-surface-variant text-xs mb-1">Or enter this code manually:</p>
              <code className="block bg-surface-container-highest p-2 rounded text-on-surface text-sm font-mono break-all">
                {setupData.secret}
              </code>
            </div>

            {/* Verification code input */}
            <div className="mb-4">
              <label className="block text-on-surface-variant text-sm mb-1">Enter verification code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-center text-2xl font-mono tracking-widest focus:border-primary outline-none"
                maxLength={6}
              />
            </div>

            {error && (
              <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setStep('setup')}
                className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleVerify}
                disabled={isLoading || code.length !== 6}
                className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-label-md active:scale-95 transition-all disabled:opacity-50"
              >
                {isLoading ? 'Verifying...' : 'Verify & Enable'}
              </button>
            </div>
          </>
        )}

        {/* Step 3: Backup Codes */}
        {step === 'backupcodes' && setupData && (
          <BackupCodes
            backupCodes={setupData.backupCodes}
            onSave={handleBackupCodesSaved}
          />
        )}
      </div>
    </div>
  )
}
