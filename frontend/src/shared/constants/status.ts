/**
 * Nguồn duy nhất cho màu + nhãn trạng thái (DESIGN.md §7.4).
 * Thêm trạng thái mới → khai báo ở đây, không tự viết map màu trong module.
 */

export type StatusTone = 'success' | 'running' | 'pending' | 'warning' | 'error' | 'neutral'

interface StatusMeta {
  tone: StatusTone
  label: string
}

export const STATUS_META: Record<string, StatusMeta> = {
  // Thành công
  completed: { tone: 'success', label: 'Hoàn thành' },
  success: { tone: 'success', label: 'Thành công' },
  connected: { tone: 'success', label: 'Đã kết nối' },
  healthy: { tone: 'success', label: 'Ổn định' },
  active: { tone: 'success', label: 'Đang bật' },

  // Đang chạy
  pending: { tone: 'pending', label: 'Đang chờ' },
  dumping: { tone: 'running', label: 'Đang dump' },
  compressing: { tone: 'running', label: 'Đang nén' },
  uploading: { tone: 'running', label: 'Đang tải lên' },
  downloading: { tone: 'running', label: 'Đang tải về' },
  creating_safety_snapshot: { tone: 'running', label: 'Đang tạo snapshot an toàn' },
  restoring: { tone: 'running', label: 'Đang khôi phục' },
  verifying: { tone: 'running', label: 'Đang xác minh' },
  running: { tone: 'running', label: 'Đang chạy' },
  syncing: { tone: 'running', label: 'Đang đồng bộ' },
  testing: { tone: 'running', label: 'Đang kiểm tra' },
  restarting: { tone: 'running', label: 'Đang khởi động lại' },

  // Cảnh báo
  partial: { tone: 'warning', label: 'Một phần' },
  warning: { tone: 'warning', label: 'Cảnh báo' },
  stale: { tone: 'warning', label: 'Lâu chưa sao lưu' },

  // Lỗi
  failed: { tone: 'error', label: 'Thất bại' },
  error: { tone: 'error', label: 'Lỗi' },
  disconnected: { tone: 'error', label: 'Mất kết nối' },
  unhealthy: { tone: 'error', label: 'Không ổn định' },
  dead: { tone: 'error', label: 'Đã hỏng' },

  // Trung tính
  cancelled: { tone: 'neutral', label: 'Đã huỷ' },
  skipped: { tone: 'neutral', label: 'Bỏ qua' },
  inactive: { tone: 'neutral', label: 'Đang tắt' },
  disabled: { tone: 'neutral', label: 'Đã tắt' },
  paused: { tone: 'neutral', label: 'Tạm dừng' },
  exited: { tone: 'neutral', label: 'Đã dừng' },
  created: { tone: 'neutral', label: 'Mới tạo' },
  locked: { tone: 'error', label: 'Bị khoá' },
}

export function getStatusMeta(status: string | null | undefined): StatusMeta {
  if (!status) return { tone: 'neutral', label: 'Không rõ' }
  return STATUS_META[status] || { tone: 'neutral', label: status }
}

/** Trạng thái còn đang chạy → cần polling */
export function isInProgress(status: string | null | undefined): boolean {
  const tone = getStatusMeta(status).tone
  return tone === 'running' || tone === 'pending'
}

export const TONE_CLASS: Record<StatusTone, { text: string; bg: string; dot: string }> = {
  success: { text: 'text-success', bg: 'bg-success/10', dot: 'bg-success' },
  running: { text: 'text-primary', bg: 'bg-primary/10', dot: 'bg-primary' },
  pending: { text: 'text-primary', bg: 'bg-primary/10', dot: 'bg-primary' },
  warning: { text: 'text-warning', bg: 'bg-warning/10', dot: 'bg-warning' },
  error: { text: 'text-error', bg: 'bg-error/10', dot: 'bg-error' },
  neutral: { text: 'text-on-surface-variant', bg: 'bg-surface-container-highest', dot: 'bg-outline' },
}
