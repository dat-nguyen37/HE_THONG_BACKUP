import { useEffect, useRef, useState } from 'react'
import { cn } from '../utils/cn'
import { IconButton } from './Button'

export interface LogLine {
  text: string
  level?: 'info' | 'success' | 'warning' | 'error' | 'debug' | string
  time?: string | null
}

export interface LogViewerProps {
  /** Mảng chuỗi hoặc dòng có level */
  lines: Array<string | LogLine>
  /** Chiều cao tối đa trước khi cuộn */
  maxHeight?: number
  /** Tự cuộn xuống cuối khi có dòng mới (chỉ khi người dùng đang ở cuối) */
  follow?: boolean
  emptyText?: string
  className?: string
  title?: string
}

const LEVEL_CLASS: Record<string, string> = {
  error: 'text-error',
  warning: 'text-warning',
  warn: 'text-warning',
  success: 'text-success',
  debug: 'text-outline',
}

/** Khung log font mono, màu theo level, nút sao chép (DESIGN.md §7.8) */
export default function LogViewer({ lines, maxHeight = 320, follow = false, emptyText = 'Chưa có log', className, title }: LogViewerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const atBottom = useRef(true)
  const [copied, setCopied] = useState(false)

  const normalized: LogLine[] = lines.map((l) => (typeof l === 'string' ? { text: l, level: guessLevel(l) } : l))

  useEffect(() => {
    const el = ref.current
    if (follow && el && atBottom.current) el.scrollTop = el.scrollHeight
  }, [follow, lines.length])

  async function copy() {
    const text = normalized.map((l) => (l.time ? `[${l.time}] ${l.text}` : l.text)).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard bị chặn — người dùng vẫn bôi đen để sao chép được
    }
  }

  return (
    <div className={cn('rounded-md border border-outline-variant bg-surface-container-lowest overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-2 h-9 pl-3 pr-1 border-b border-outline-variant">
        <span className="text-label-md text-on-surface-variant">{title ?? `${normalized.length} dòng`}</span>
        <IconButton icon={copied ? 'check' : 'content_copy'} label={copied ? 'Đã sao chép' : 'Sao chép log'} size="sm" onClick={copy} disabled={normalized.length === 0} />
      </div>
      <div
        ref={ref}
        role="log"
        aria-live={follow ? 'polite' : undefined}
        onScroll={(e) => {
          const el = e.currentTarget
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24
        }}
        className="overflow-auto p-3 font-mono text-[12.5px] leading-relaxed"
        style={{ maxHeight }}
      >
        {normalized.length === 0 ? (
          <p className="text-outline">{emptyText}</p>
        ) : (
          normalized.map((l, i) => (
            <div key={i} className={cn('whitespace-pre-wrap break-words', LEVEL_CLASS[l.level ?? ''] ?? 'text-on-surface-variant')}>
              {l.time && <span className="text-outline mr-2">{l.time}</span>}
              {l.text}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function guessLevel(line: string): string | undefined {
  if (/❌|\berror\b|\bfailed\b|lỗi|thất bại/i.test(line)) return 'error'
  if (/⚠️|\bwarn(ing)?\b|cảnh báo/i.test(line)) return 'warning'
  if (/✅|\bsuccess\b|thành công|hoàn thành/i.test(line)) return 'success'
  return undefined
}
