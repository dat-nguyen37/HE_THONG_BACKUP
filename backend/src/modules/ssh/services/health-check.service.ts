/**
 * Health Check Service
 * Tự động test kết nối DB connections + SSH servers mỗi 30 phút
 */

import sshRepository from '../repositories/ssh.repository'
import databaseTester from '../../connection/services/database-tester.service'
import sshService from './ssh.service'
import encryptionService from '../../connection/services/encryption.service'
import { withUriPassword } from '../../../utils/mongo-uri'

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

let healthCache: HealthCheckResult | null = null
let lastCheckTime: Date | null = null

const healthCheckService = {
  async getHealthStatus(userId: string): Promise<HealthCheckResult> {
    if (healthCache && lastCheckTime) {
      const age = Date.now() - lastCheckTime.getTime()
      if (age < 5 * 60 * 1000) {
        return healthCache
      }
    }
    return this.runHealthCheck(userId)
  },

  async runHealthCheck(userId: string): Promise<HealthCheckResult> {
    const checkedAt = new Date()

    const [dbConnections, sshServers] = await Promise.all([
      this.checkDbConnections(userId),
      this.checkSshServers(userId),
    ])

    const result: HealthCheckResult = {
      dbConnections,
      sshServers,
      checkedAt,
    }

    healthCache = result
    lastCheckTime = checkedAt

    return result
  },

  async checkDbConnections(userId: string): Promise<ConnectionHealth[]> {
    const connections = await sshRepository.findUserConnections(userId)

    const results = await Promise.all(
      connections.map(async (conn: any) => {
        const start = Date.now()
        try {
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
            uri: withUriPassword(conn.uri, password),
          })

          await sshRepository.updateConnectionStatus(
            conn.id,
            testResult.success ? 'connected' : 'error'
          )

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
          await sshRepository.updateConnectionStatus(conn.id, 'error')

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

  async checkSshServers(userId: string): Promise<ConnectionHealth[]> {
    const servers = await sshRepository.findAllByUser(userId)

    const results = await Promise.all(
      servers.map(async (server: any) => {
        try {
          const testResult = await sshService.testConnection({
            host: server.host,
            port: server.port,
            username: server.username,
            auth_type: server.auth_type,
            password: server.getPassword() || undefined,
            private_key: server.getPrivateKey() || undefined,
            passphrase: server.getPassphrase() || undefined,
            // Không gửi mật khẩu tới server có host key lạ
            expected_host_key: server.host_key_fingerprint,
          })

          await sshRepository.updateStatus(
            server.id,
            testResult.success ? 'connected' : 'error'
          )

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
          await sshRepository.updateStatus(server.id, 'error')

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

  async getHealthSummary(userId: string) {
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
