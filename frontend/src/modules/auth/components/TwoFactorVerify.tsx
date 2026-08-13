import { useState } from 'react'
import { twoFactorApi } from '../../../services/twoFactorApi'
import { ApiError } from '../../../services/api'

interface TwoFactorVerifyProps {
  tempToken: string
  onSuccess: (data: any) => void
  onBack: () => void
}

export default function TwoFactorVerify({ tempToken, onSuccess, onBack }: TwoFactorVerifyProps) {
  const [code, setCode] = useState('')
  const [backupCode, setBackupCode] = useState('')
  const [useBackupCode, setUseBackupCode] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleVerify() {
    const codeToVerify = useBackupCode ? backupCode : code
    if (!codeToVerify) return

    setIsLoading(true)
    setError(null)
    try {
      const result = await twoFactorApi.loginVerify(tempToken, codeToVerify)
      onSuccess(result)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  function handleKeyPress(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && (useBackupCode ? backupCode : code)) {
      handleVerify()
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <span className="material-symbols-outlined text-primary text-[28px]">security</span>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">Two-Factor Verification</h2>
      </div>

      {!useBackupCode ? (
        <>
          <p className="text-on-surface-variant text-sm">
            Enter the 6-digit code from your authenticator app.
          </p>

          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            onKeyPress={handleKeyPress}
            placeholder="000000"
            className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-center text-2xl font-mono tracking-widest focus:border-primary outline-none"
            maxLength={6}
            autoFocus
          />
        </>
      ) : (
        <>
          <p className="text-on-surface-variant text-sm">
            Enter one of your backup codes.
          </p>

          <input
            type="text"
            value={backupCode}
            onChange={(e) => setBackupCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8))}
            onKeyPress={handleKeyPress}
            placeholder="XXXXXXXX"
            className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface text-center text-lg font-mono tracking-widest focus:border-primary outline-none uppercase"
            maxLength={8}
            autoFocus
          />
        </>
      )}

      {error && (
        <div className="p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
          {error}
        </div>
      )}

      <button
        onClick={handleVerify}
        disabled={isLoading || !(useBackupCode ? backupCode : code)}
        className="w-full py-2.5 bg-primary text-on-primary rounded-lg font-label-md active:scale-95 transition-all disabled:opacity-50"
      >
        {isLoading ? 'Verifying...' : 'Verify'}
      </button>

      {/* Toggle backup code */}
      <div className="text-center">
        <button
          onClick={() => {
            setUseBackupCode(!useBackupCode)
            setError(null)
          }}
          className="text-primary text-sm hover:underline"
        >
          {useBackupCode ? 'Use authenticator app instead' : 'Use a backup code'}
        </button>
      </div>

      {/* Back button */}
      <div className="text-center">
        <button
          onClick={onBack}
          className="text-on-surface-variant text-sm hover:underline"
        >
          ← Back to login
        </button>
      </div>
    </div>
  )
}
