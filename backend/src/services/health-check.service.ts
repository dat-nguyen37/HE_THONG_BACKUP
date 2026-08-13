/**
 * Health Check Service
 * Tự động test kết nối DB connections + SSH servers mỗi 30 phút
 */

import Connection from '../database/models/Connection'
import SshServer from '../database/models/SshServer'
import databaseTester from './database-tester.service'
import sshService from './ssh.service'
import encryptionService from './encryption.service'

export interface ConnectionHealth {
  id: string
  name: string
  type: string
  status: 'connected' | 'disconnected' | 'error'
  lastCheckedAt: Date | null
  latencyMs: number | null
  errorMessage: string | null
}

export interface HealthCheckResult {
  dbConnections: ConnectionHealth[]
  sshServers: ConnectionHealth[]
  checkedAt: Date
}

// Cache kết quả health check
let healthCache: HealthCheckResult | null = null
let lastCheckTime: Date | null = null

const CHECK_INTERVAL = 30 * 60 * 1000 // 30 minutes

const healthCheckService = {
  /**
   * Get cached health check results
   * Nếu chưa có cache hoặc cache quá cũ → chạy check mới
   */
  async getHealthStatus(userId: string): Promise<HealthCheckResult> {
    // Nếu cache còn fresh (< 5 phút) → trả cache
    if (healthCache && lastCheckTime) {
      const age = Date.now() - lastCheckTime.getTime()
      if (age < 5 * 60 * 1000) {
        return healthCache
      }
    }

    // Chạy health check mới
    return this.runHealthCheck(userId)
  },

  /**
   * Force run health check (manual trigger)
   */
  async runHealthCheck(userId: string): Promise<HealthCheckResult> {
    const checkedAt = new Date()

    // Test DB connections và SSH servers song song
    const [dbConnections, sshServers] = await Promise.all([
      this.checkDbConnections(userId),
      this.checkSshServers(userId),
    ])

    const result: HealthCheckResult = {
      dbConnections,
      sshServers,
      checkedAt,
    }

    // Update cache
    healthCache = result
    lastCheckTime = checkedAt

    return result
  },

  /**
   * Test tất cả DB connections
   */
  async checkDbConnections(userId: string): Promise<ConnectionHealth[]> {
    const connections = await Connection.findAll({
      where: { createdBy: userId },
    })

    const results = await Promise.all(
      connections.map(async (conn) => {
        const start = Date.now()
        try {
          // Decrypt password properly
          const password = encryptionService.decrypt(
            conn.passwordEncrypted,
            conn.encryptionIv,
            conn.encryptionTag,
          )

          const testResult = await databaseTester.test({
            type: conn.type,
            host: conn.host,
            port: conn.port,
            username: conn.username,
            password,
            databaseName: conn.databaseName,
            uri: conn.uri || undefined,
          })

          // Update connection status in DB
          await conn.update({
            status: testResult.success ? 'connected' : 'error',
            lastPingAt: new Date(),
            lastPingMs: testResult.latencyMs || Date.now() - start,
            errorMessage: testResult.success ? null : testResult.message,
          })

          return {
            id: conn.id,
            name: conn.name,
            type: conn.type,
            status: testResult.success ? 'connected' as const : 'error' as const,
            lastCheckedAt: new Date(),
            latencyMs: testResult.latencyMs || Date.now() - start,
            errorMessage: testResult.success ? null : testResult.message,
          }
        } catch (error: any) {
          await conn.update({
            status: 'error',
            lastPingAt: new Date(),
            errorMessage: error.message,
          }).catch(() => {})

          return {
            id: conn.id,
            name: conn.name,
            type: conn.type,
            status: 'error' as const,
            lastCheckedAt: new Date(),
            latencyMs: null,
            errorMessage: error.message,
          }
        }
      })
    )

    return results
  },

  /**
   * Test tất cả SSH servers
   */
  async checkSshServers(userId: string): Promise<ConnectionHealth[]> {
    const servers = await SshServer.findAll({
      where: { created_by: userId },
    })

    const results = await Promise.all(
      servers.map(async (server) => {
        try {
          const testResult = await sshService.testConnection({
            host: server.host,
            port: server.port,
            username: server.username,
            auth_type: server.auth_type,
            password: server.getPassword() || undefined,
            private_key: server.getPrivateKey() || undefined,
            passphrase: server.getPassphrase() || undefined,
          })

          // Update server status in DB
          await server.update({
            status: testResult.success ? 'connected' : 'error',
            last_connected_at: testResult.success ? new Date() : server.last_connected_at,
          })

          return {
            id: server.id,
            name: server.name,
            type: 'ssh',
            status: testResult.success ? 'connected' as const : 'error' as const,
            lastCheckedAt: new Date(),
            latencyMs: testResult.latencyMs,
            errorMessage: testResult.success ? null : testResult.message,
          }
        } catch (error: any) {
          await server.update({
            status: 'error',
          }).catch(() => {})

          return {
            id: server.id,
            name: server.name,
            type: 'ssh',
            status: 'error' as const,
            lastCheckedAt: new Date(),
            latencyMs: null,
            errorMessage: error.message,
          }
        }
      })
    )

    return results
  },

  /**
   * Get health summary counts
   */
  async getHealthSummary(userId: string): Promise<{
    dbTotal: number
    dbConnected: number
    dbDisconnected: number
    sshTotal: number
    sshConnected: number
    sshDisconnected: number
    lastCheckedAt: Date | null
  }> {
    const health = await this.getHealthStatus(userId)

    const dbConnected = health.dbConnections.filter(c => c.status === 'connected').length
    const sshConnected = health.sshServers.filter(s => s.status === 'connected').length

    return {
      dbTotal: health.dbConnections.length,
      dbConnected,
      dbDisconnected: health.dbConnections.length - dbConnected,
      sshTotal: health.sshServers.length,
      sshConnected,
      sshDisconnected: health.sshServers.length - sshConnected,
      lastCheckedAt: health.checkedAt,
    }
  },
}

export default healthCheckService
