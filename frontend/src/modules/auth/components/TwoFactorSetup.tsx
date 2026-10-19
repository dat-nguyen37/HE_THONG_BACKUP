import { FormEvent, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { twoFactorApi } from '../../../services/twoFactorApi'
import type { TwoFactorSetupResponse } from '../../../shared/types'
import BackupCodes from './BackupCodes'
import Button from '../../../shared/components/Button'
import Stepper from '../../../shared/components/Stepper'
import { Field, Input } from '../../../shared/components/Field'
import { ErrorState } from '../../../shared/components/States'
import { errorMessage } from '../../../shared/providers/ToastProvider'

interface TwoFactorSetupProps {
  onSuccess: () => void
  onCancel: () => void
}

const STEPS = [
  { key: 'scan', label: 'Quét mã QR' },
  { key: 'verify', label: 'Nhập mã' },
  { key: 'codes', label: 'Lưu mã dự phòng' },
]

/** Bật 2FA: tạo secret → quét QR → xác nhận mã → lưu mã dự phòng */
export default function TwoFactorSetup({ onSuccess, onCancel }: TwoFactorSetupProps) {
  const [step, setStep] = useState(0)
  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function start() {
    setLoading(true)
    setError(null)
    try {
      setSetupData(await twoFactorApi.setup())
      setStep(1)
    } catch (err) {
      setError(errorMessage(err, 'Không khởi tạo được 2FA'))
    } finally {
      setLoading(false)
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault()
    if (code.length !== 6) return
    setLoading(true)
    setError(null)
    try {
      await twoFactorApi.verify(code)
      setStep(2)
    } catch (err) {
      setError(errorMessage(err, 'Mã không đúng'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Stepper steps={STEPS} current={step === 0 ? 0 : step} />

      {step === 0 && (
        <div className="flex flex-col gap-4">
          <p className="text-body-md text-on-surface-variant">
            Cần ứng dụng Authenticator trên điện thoại (Google Authenticator, Microsoft Authenticator, Authy…).
          </p>
          {error && <ErrorState variant="inline" message={error} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onCancel}>
              Huỷ
            </Button>
            <Button variant="primary" onClick={start} loading={loading}>
              Bắt đầu
            </Button>
          </div>
        </div>
      )}

      {step === 1 && setupData && (
        <form onSubmit={verify} className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
            <div className="rounded-md bg-white p-3 shrink-0">
              <QRCodeSVG value={setupData.qrCodeUrl} size={160} />
            </div>
            <div className="flex flex-col gap-2 min-w-0 text-body-sm text-on-surface-variant">
              <p>Mở ứng dụng Authenticator và quét mã QR. Không quét được thì nhập khoá thủ công:</p>
              <code className="block rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 font-mono text-on-surface break-all select-all">
                {setupData.secret}
              </code>
            </div>
          </div>
          <Field label="Mã 6 số trong ứng dụng">
            {(id) => (
              <Input
                id={id}
                mono
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="text-center tracking-[0.4em] text-headline-sm h-11"
              />
            )}
          </Field>
          {error && <ErrorState variant="inline" message={error} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onCancel}>
              Huỷ
            </Button>
            <Button variant="primary" type="submit" loading={loading} disabled={code.length !== 6}>
              Xác nhận
            </Button>
          </div>
        </form>
      )}

      {step === 2 && setupData && <BackupCodes backupCodes={setupData.backupCodes} onSave={onSuccess} />}
    </div>
  )
}
