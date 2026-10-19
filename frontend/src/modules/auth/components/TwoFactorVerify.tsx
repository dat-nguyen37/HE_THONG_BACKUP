import { FormEvent, useState } from 'react'
import { twoFactorApi } from '../../../services/twoFactorApi'
import Button from '../../../shared/components/Button'
import { Field, Input } from '../../../shared/components/Field'
import { ErrorState } from '../../../shared/components/States'
import { errorMessage } from '../../../shared/providers/ToastProvider'

interface TwoFactorVerifyProps {
  tempToken: string
  onSuccess: (data: any) => void
  onBack: () => void
}

/** Bước 2 khi đăng nhập: mã TOTP 6 số hoặc mã dự phòng 8 ký tự */
export default function TwoFactorVerify({ tempToken, onSuccess, onBack }: TwoFactorVerifyProps) {
  const [useBackup, setUseBackup] = useState(false)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ready = useBackup ? code.length === 8 : code.length === 6

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!ready) return
    setLoading(true)
    setError(null)
    try {
      onSuccess(await twoFactorApi.loginVerify(tempToken, code))
    } catch (err) {
      setError(errorMessage(err, 'Mã không đúng'))
      setCode('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field label={useBackup ? 'Mã dự phòng (8 ký tự)' : 'Mã xác thực (6 số)'}>
        {(id) => (
          <Input
            id={id}
            mono
            autoFocus
            autoComplete="one-time-code"
            inputMode={useBackup ? 'text' : 'numeric'}
            maxLength={useBackup ? 8 : 6}
            placeholder={useBackup ? 'XXXXXXXX' : '000000'}
            value={code}
            invalid={!!error}
            onChange={(e) => setCode(useBackup ? e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) : e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="h-12 text-center text-headline-sm tracking-[0.4em]"
          />
        )}
      </Field>
      {error && <ErrorState variant="inline" title={error} />}
      <Button variant="primary" size="lg" type="submit" fullWidth loading={loading} disabled={!ready}>
        Xác nhận
      </Button>
      <div className="flex items-center justify-between text-body-sm">
        <button type="button" onClick={onBack} className="text-on-surface-variant hover:text-on-surface">
          ← Quay lại
        </button>
        <button
          type="button"
          onClick={() => {
            setUseBackup((v) => !v)
            setCode('')
            setError(null)
          }}
          className="text-primary hover:underline"
        >
          {useBackup ? 'Dùng mã từ ứng dụng' : 'Mất điện thoại? Dùng mã dự phòng'}
        </button>
      </div>
    </form>
  )
}
