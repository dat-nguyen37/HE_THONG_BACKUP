import { useState } from 'react'
import Button from '../../../shared/components/Button'
import Icon from '../../../shared/components/Icon'

interface BackupCodesProps {
  backupCodes: string[]
  onSave: () => void
}

/** Hiện mã dự phòng sau khi bật 2FA — chỉ hiện một lần */
export default function BackupCodes({ backupCodes, onSave }: BackupCodesProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(backupCodes.join('\n'))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard bị chặn — mã vẫn bôi đen được (select-all)
    }
  }

  function handleDownload() {
    const text = ['InfraHub — mã dự phòng 2FA', '', 'Mỗi mã chỉ dùng được một lần.', '', ...backupCodes].join('\n')
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'infrahub-ma-du-phong.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-md text-on-surface-variant">Dùng các mã này để đăng nhập khi mất ứng dụng Authenticator. Mỗi mã dùng được một lần.</p>
      <ul className="grid grid-cols-2 gap-2">
        {backupCodes.map((c) => (
          <li key={c} className="rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-center font-mono text-body-md tracking-wider text-on-surface select-all">
            {c}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button icon={copied ? 'check' : 'content_copy'} onClick={handleCopy} className="flex-1">
          {copied ? 'Đã sao chép' : 'Sao chép'}
        </Button>
        <Button icon="download" onClick={handleDownload} className="flex-1">
          Tải về
        </Button>
      </div>
      <p className="flex items-start gap-2 text-body-sm text-warning">
        <Icon name="warning" size={16} className="mt-px" />
        Lưu mã ngay — bạn sẽ không xem lại được.
      </p>
      <Button variant="primary" onClick={onSave}>
        Tôi đã lưu mã
      </Button>
    </div>
  )
}
