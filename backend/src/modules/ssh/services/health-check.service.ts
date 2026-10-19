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

/** Cache theo từng user (trước đây dùng chung một biến → user này nhận kết quả của user khác) */
const healthCache = new Map<string, HealthCheckResult>()

const healthCheckService = {
  async getHealthStatus(userId: string): Promise<HealthCheckResult> {
    const cached = healthCache.get(userId)
    if (cached && Date.now() - cached.checkedAt.getTime() < 5 * 60 * 1000) {
      return cached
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

    healthCache.set(userId, result)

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

  /**
   * Tóm tắt cho Tổng quan: đọc trạng thái đã lưu trong DB (scheduler 30 phút / nút Kiểm tra cập nhật).
   * Không kiểm tra trực tiếp trong request — trước đây mỗi lần mở Tổng quan (cache hết hạn) phải chờ
   * kết nối thử mọi CSDL + máy SSH, làm chậm cả các API khác.
   */
  async getHealthSummary(userId: string) {
    const [connections, servers] = await Promise.all([
      sshRepository.findUserConnections(userId),
      sshRepository.findAllByUser(userId),
    ])

    const dbConnected = connections.filter((c: any) => c.status === 'connected').length
    const sshConnected = servers.filter((s: any) => s.status === 'connected').length

    return {
      dbTotal: connections.length,
      dbConnected,
      dbDisconnected: connections.length - dbConnected,
      sshTotal: servers.length,
      sshConnected,
      sshDisconnected: servers.length - sshConnected,
      lastCheckedAt: healthCache.get(userId)?.checkedAt ?? null,
    }
  },
}

export default healthCheckService
