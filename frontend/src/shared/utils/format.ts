/**
 * Định dạng dữ liệu hiển thị — nguồn duy nhất (DESIGN.md §8).
 * Không gọi toLocaleString() trực tiếp trong component.
 */
import { getStatusMeta, TONE_CLASS } from '../constants/status'

const LOCALE = 'vi-VN'

// ─── Dung lượng ──────────────────────────────────────────────────────────────

/** 17,5 MB (1 chữ số thập phân, dấu phẩy thập phân) */
export function formatFileSize(bytes: number | string | null | undefined): string {
  const n = typeof bytes === 'string' ? Number(bytes) : bytes
  if (n === null || n === undefined || !Number.isFinite(n) || n <= 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  const i = Math.min(Math.floor(Math.log(n) / Math.log(k)), sizes.length - 1)
  const value = n / Math.pow(k, i)
  return `${value.toLocaleString(LOCALE, { maximumFractionDigits: i === 0 ? 0 : 1 })} ${sizes[i]}`
}

/** Số đếm: 1.284 */
export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '0'
  return n.toLocaleString(LOCALE)
}

// ─── Thời lượng ──────────────────────────────────────────────────────────────

/** 850 ms · 4,4 giây · 2 phút 13 giây · 1 giờ 5 phút */
export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || ms < 0) return '—'
  if (ms < 1000) return `${Math.round(ms)} ms`
  const totalSeconds = ms / 1000
  if (totalSeconds < 60) return `${totalSeconds.toLocaleString(LOCALE, { maximumFractionDigits: 1 })} giây`
  const s = Math.floor(totalSeconds)
  const hours = Math.floor(s / 3600)
  const minutes = Math.floor((s % 3600) / 60)
  const seconds = s % 60
  if (hours > 0) return minutes > 0 ? `${hours} giờ ${minutes} phút` : `${hours} giờ`
  return seconds > 0 ? `${minutes} phút ${seconds} giây` : `${minutes} phút`
}

// ─── Ngày giờ ────────────────────────────────────────────────────────────────

function toDate(date: string | number | Date | null | undefined): Date | null {
  if (date === null || date === undefined || date === '') return null
  const d = date instanceof Date ? date : new Date(date)
  return Number.isNaN(d.getTime()) ? null : d
}

/** 19/10/2026 14:05 */
export function formatTimestamp(date: string | number | Date | null | undefined): string {
  const d = toDate(date)
  if (!d) return '—'
  return d.toLocaleString(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
}

/** 19/10/2026 */
export function formatDate(date: string | number | Date | null | undefined): string {
  const d = toDate(date)
  if (!d) return '—'
  return d.toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** 14:05 */
export function formatTime(date: string | number | Date | null | undefined): string {
  const d = toDate(date)
  if (!d) return '—'
  return d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', hour12: false })
}

/** vừa xong · 5 phút trước · 3 giờ trước · hôm qua · 4 ngày trước · 19/10/2026 */
export function formatRelativeTime(date: string | number | Date | null | undefined): string {
  const d = toDate(date)
  if (!d) return '—'
  const diffMs = Date.now() - d.getTime()
  if (diffMs < 0) return formatTimestamp(d)
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'vừa xong'
  if (mins < 60) return `${mins} phút trước`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'hôm qua'
  if (days < 7) return `${days} ngày trước`
  return formatDate(d)
}

/** Lần chạy kế tiếp: sau 5 phút · sau 3 giờ · sau 2 ngày · quá hạn */
export function formatNextRun(date: string | number | Date | null | undefined): string {
  const d = toDate(date)
  if (!d) return '—'
  const diffMs = d.getTime() - Date.now()
  if (diffMs < -60000) return 'quá hạn'
  const mins = Math.max(0, Math.round(diffMs / 60000))
  if (mins < 1) return 'sắp chạy'
  if (mins < 60) return `sau ${mins} phút`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `sau ${hours} giờ`
  return `sau ${Math.floor(hours / 24)} ngày`
}

/** Thứ trong tuần ngắn: T2, T3 … CN */
export function formatWeekdayShort(date: string | number | Date | null | undefined): string {
  const d = toDate(date)
  if (!d) return ''
  const day = d.getDay()
  return day === 0 ? 'CN' : `T${day + 1}`
}

// ─── Cron ────────────────────────────────────────────────────────────────────

const WEEKDAYS = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']
const isNum = (v: string) => /^\d+$/.test(v)
const pad = (v: string) => v.padStart(2, '0')

/** Mô tả cron 5 trường bằng tiếng Việt; không nhận dạng được → trả nguyên biểu thức */
export function describeCron(expression: string | null | undefined): string {
  if (!expression) return '—'
  const parts = expression.trim().split(/\s+/)
  if (parts.length !== 5) return expression
  const [min, hour, dom, month, dow] = parts

  const step = (v: string) => (/^\*\/(\d+)$/.exec(v) || [])[1]

  if (step(min) && hour === '*' && dom === '*' && month === '*' && dow === '*') return `Mỗi ${step(min)} phút`
  if (min === '*' && hour === '*' && dom === '*' && month === '*' && dow === '*') return 'Mỗi phút'
  if (isNum(min) && hour === '*' && dom === '*' && month === '*' && dow === '*')
    return min === '0' ? 'Mỗi giờ' : `Mỗi giờ vào phút ${min}`
  if (isNum(min) && step(hour) && dom === '*' && month === '*' && dow === '*') return `Mỗi ${step(hour)} giờ`

  if (!isNum(min) || !isNum(hour)) return expression
  const at = `${pad(hour)}:${pad(min)}`

  if (dom === '*' && month === '*' && dow === '*') return `Hằng ngày lúc ${at}`
  if (dom === '*' && month === '*' && dow === '1-5') return `Thứ 2 – Thứ 6 lúc ${at}`
  if (dom === '*' && month === '*' && isNum(dow)) return `${WEEKDAYS[Number(dow) % 7]} hằng tuần lúc ${at}`
  if (dom === '*' && month === '*' && /^\d+(,\d+)+$/.test(dow)) {
    const names = dow.split(',').map((d) => WEEKDAYS[Number(d) % 7]).join(', ')
    return `${names} hằng tuần lúc ${at}`
  }
  if (isNum(dom) && month === '*' && dow === '*') return `Ngày ${dom} hằng tháng lúc ${at}`
  if (isNum(dom) && isNum(month) && dow === '*') return `Ngày ${dom} tháng ${month} hằng năm lúc ${at}`
  if (dom === '*' && isNum(month) && dow === '*') return `Hằng ngày trong tháng ${month} lúc ${at}`
  return expression
}

// ─── Khác ────────────────────────────────────────────────────────────────────

/** Rút gọn checksum/hash: a3f9…c21e */
export function shortHash(hash: string | null | undefined, head = 4, tail = 4): string {
  if (!hash) return '—'
  return hash.length <= head + tail + 1 ? hash : `${hash.slice(0, head)}…${hash.slice(-tail)}`
}


/** @deprecated Dùng <StatusBadge>. Giữ cho code cũ chưa chuyển. */
export function getRestoreStatusInfo(status: string) {
  const meta = getStatusMeta(status)
  return { label: meta.label, color: TONE_CLASS[meta.tone].text, bgColor: TONE_CLASS[meta.tone].bg }
}

const LOG_COLORS: Record<string, string> = {
  info: 'text-on-surface-variant',
  success: 'text-success',
  warning: 'text-warning',
  warn: 'text-warning',
  error: 'text-error',
  debug: 'text-outline',
}

export function getLogColor(level: string): string {
  return LOG_COLORS[level] || 'text-on-surface-variant'
}
