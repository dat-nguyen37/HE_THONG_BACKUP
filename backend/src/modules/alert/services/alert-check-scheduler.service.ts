/**
 * Alert Check Scheduler
 * Mỗi giờ (lần đầu sau 2 phút khởi động): CSDL lâu chưa sao lưu, kho sắp đầy, sao lưu lỗi chưa có cảnh báo.
 * Ngưỡng theo cài đặt thông báo của từng user (missingBackupDays, storageWarningPercent).
 */
import alertService from './alert.service'

const CHECK_INTERVAL = 60 * 60 * 1000 // 1 giờ
const FIRST_RUN_DELAY = 2 * 60 * 1000

let intervalId: ReturnType<typeof setInterval> | null = null
let firstRunId: ReturnType<typeof setTimeout> | null = null
let running = false

async function runAllChecks() {
  if (running) return // lần trước chưa xong
  running = true
  try {
    const userIds = await alertService.listActiveUserIds()
    for (const userId of userIds) {
      try {
        const r = await alertService.runChecks(userId)
        if (r.failed + r.missing + r.storage > 0) {
          console.log(`⏰ [AlertCheck] User ${userId}: +${r.missing} lâu chưa sao lưu, +${r.storage} dung lượng, +${r.failed} sao lưu lỗi`)
        }
      } catch (err: any) {
        console.error(`❌ [AlertCheck] User ${userId}:`, err.message)
      }
    }
  } catch (err: any) {
    console.error('❌ [AlertCheck] Scheduler error:', err.message)
  } finally {
    running = false
  }
}

const alertCheckScheduler = {
  start() {
    if (intervalId) return
    firstRunId = setTimeout(runAllChecks, FIRST_RUN_DELAY)
    intervalId = setInterval(runAllChecks, CHECK_INTERVAL)
  },

  stop() {
    if (firstRunId) clearTimeout(firstRunId)
    if (intervalId) clearInterval(intervalId)
    firstRunId = null
    intervalId = null
  },

  /** Chạy ngay (dùng khi test) */
  runNow: runAllChecks,
}

export default alertCheckScheduler
