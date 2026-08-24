/**
 * Health Check Scheduler
 * Tự động test kết nối DB connections + SSH servers mỗi 30 phút
 */

import healthCheckService from './health-check.service'
import User from '../../../database/models/User'

const CHECK_INTERVAL = 30 * 60 * 1000 // 30 minutes

let intervalId: ReturnType<typeof setInterval> | null = null

/**
 * Run health check for all users
 */
async function runScheduledHealthCheck() {
  console.log('[HealthCheck] Starting scheduled health check...')

  try {
    // Lấy tất cả users
    const users = await User.findAll({
      attributes: ['id'],
    })

    console.log(`[HealthCheck] Checking ${users.length} users...`)

    for (const user of users) {
      try {
        const result = await healthCheckService.runHealthCheck(user.id)
        const dbOk = result.dbConnections.filter(c => c.status === 'connected').length
        const sshOk = result.sshServers.filter(s => s.status === 'connected').length
        console.log(`[HealthCheck] User ${user.id}: DB ${dbOk}/${result.dbConnections.length}, SSH ${sshOk}/${result.sshServers.length}`)
      } catch (err: any) {
        console.error(`[HealthCheck] Error checking user ${user.id}:`, err.message)
      }
    }

    console.log('[HealthCheck] Scheduled health check completed')
  } catch (error: any) {
    console.error('[HealthCheck] Scheduler error:', error.message)
  }
}

const healthCheckScheduler = {
  /**
   * Start the health check scheduler
   */
  start() {
    if (intervalId) {
      console.log('[HealthCheck] Scheduler already running')
      return
    }

    console.log(`[HealthCheck] Starting scheduler (interval: ${CHECK_INTERVAL / 1000}s)`)

    // Chạy lần đầu sau 60 giây (để server start xong)
    setTimeout(() => {
      runScheduledHealthCheck()
    }, 60_000)

    // Sau đó chạy mỗi 30 phút
    intervalId = setInterval(() => {
      runScheduledHealthCheck()
    }, CHECK_INTERVAL)
  },

  /**
   * Stop the health check scheduler
   */
  stop() {
    if (intervalId) {
      clearInterval(intervalId)
      intervalId = null
      console.log('[HealthCheck] Scheduler stopped')
    }
  },

  /**
   * Manual trigger for a specific user
   */
  async checkNow(userId: string) {
    return healthCheckService.runHealthCheck(userId)
  },
}

export default healthCheckScheduler
