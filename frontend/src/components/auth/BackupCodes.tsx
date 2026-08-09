import { useState } from 'react'

interface BackupCodesProps {
  backupCodes: string[]
  onSave: () => void
}

export default function BackupCodes({ backupCodes, onSave }: BackupCodesProps) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    const text = backupCodes.join('\n')
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleDownload() {
    const text = [
      'WebBackupManager - Backup Codes',
      '================================',
      '',
      'Keep these codes in a safe place.',
      'Each code can only be used once.',
      '',
      ...backupCodes,
    ].join('\n')

    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'webbackupmanager-backup-codes.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="flex items-center gap-3 mb-4">
        <span className="material-symbols-outlined text-[#f59e0b] text-[28px]">warning</span>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">Save Your Backup Codes</h2>
      </div>

      <p className="text-on-surface-variant text-sm mb-4">
        These codes can be used to log in if you lose access to your authenticator app.
      </p>

      {/* Backup codes grid */}
      <div className="bg-surface-container-highest rounded-lg p-4 mb-4">
        <div className="grid grid-cols-2 gap-2">
          {backupCodes.map((code, index) => (
            <code
              key={index}
              className="block text-on-surface text-sm font-mono py-1 text-center"
            >
              {code}
            </code>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 mb-4">
        <button
          onClick={handleCopy}
          className="flex-1 py-2.5 border border-outline-variant text-on-surface rounded-lg font-label-md hover:bg-surface-container-high transition-colors active:scale-95"
        >
          {copied ? '✓ Copied!' : 'Copy Codes'}
        </button>
        <button
          onClick={handleDownload}
          className="flex-1 py-2.5 border border-outline-variant text-on-surface rounded-lg font-label-md hover:bg-surface-container-high transition-colors active:scale-95"
        >
          Download
        </button>
      </div>

      {/* Warning */}
      <div className="bg-[#f59e0b]/10 border border-[#f59e0b]/20 rounded-lg p-3 mb-4">
        <p className="text-[#f59e0b] text-sm">
          ⚠️ Each code can only be used once! Save them now - you won't be able to see them again.
        </p>
      </div>

      {/* Done button */}
      <button
        onClick={onSave}
        className="w-full py-2.5 bg-primary text-on-primary rounded-lg font-label-md active:scale-95 transition-all"
      >
        I've saved my codes
      </button>
    </>
  )
}
