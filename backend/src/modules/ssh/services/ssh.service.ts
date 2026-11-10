/**
 * SSH Server Management Service
 * Core service for SSH connections and Docker operations
 */

import { Client, ClientChannel, ConnectConfig } from 'ssh2'
import { Readable } from 'stream'
import crypto from 'crypto'
import sshRepository from '../repositories/ssh.repository'
import User from '../../../database/models/User'
import { AppError, NotFoundError } from '../../auth/types/auth.types'
import {
  CreateSshServerDTO, UpdateSshServerDTO, SshServerResponse,
  TestConnectionDTO, TestConnectionResult,
  DockerContainer, DockerContainerDetail,
  DirectoryEntry, DiskUsage, SystemInfo,
} from '../types/ssh.types'

// ─── SSH Connection Cache ────────────────────────────────────────────────

const connectionCache = new Map<string, { client: Client; lastActive: number }>()
const IDLE_TIMEOUT = 5 * 60 * 1000
// Kết nối đang mở dở — request đồng thời chờ chung thay vì mở thêm client
const pendingConnections = new Map<string, Promise<Client>>()
// Các phiên PTY shell đang mở cho Web Terminal
const activeTerminalSessions = new Map<string, { userId: string; serverId: string; stream: ClientChannel }>()

setInterval(() => {
  const now = Date.now()
  for (const [serverId, conn] of connectionCache) {
    if (now - conn.lastActive > IDLE_TIMEOUT) {
      conn.client.end()
      connectionCache.delete(serverId)
      sshRepository.updateStatus(serverId, 'disconnected').catch(() => {})
    }
  }
}, 60_000).unref()

// ─── Helpers ─────────────────────────────────────────────────────────────

/** Vân tay host key dạng OpenSSH: SHA256:<base64 không padding> */
export function hostKeyFingerprint(key: Buffer): string {
  return 'SHA256:' + crypto.createHash('sha256').update(key).digest('base64').replace(/=+$/, '')
}

const HOST_KEY_MISMATCH_MESSAGE =
  'Host key của server đã thay đổi (có thể bị giả mạo / tấn công MITM). ' +
  'Nếu bạn vừa cài lại server, hãy cập nhật server với tuỳ chọn "chấp nhận host key mới".'

/**
 * Kiểm tra host key (TOFU — tin lần đầu):
 * - Chưa có vân tay lưu → chấp nhận, ghi vào onFirstSeen để lưu lại
 * - Đã có → bắt buộc khớp, không khớp → từ chối (ssh2 báo lỗi xác minh)
 */
function makeHostVerifier(expected: string | null | undefined, onSeen: (fp: string) => void) {
  return (key: Buffer): boolean => {
    const fp = hostKeyFingerprint(key)
    onSeen(fp)
    return !expected || expected === fp
  }
}

function friendlySshError(err: Error, seenFingerprint: string | null, expected: string | null | undefined): string {
  if (expected && seenFingerprint && seenFingerprint !== expected) {
    return `${HOST_KEY_MISMATCH_MESSAGE} (đã lưu ${expected}, server trả về ${seenFingerprint})`
  }
  return err.message
}

function buildSshConfig(server: any): ConnectConfig {
  const config: ConnectConfig = {
    host: server.host,
    port: server.port,
    username: server.username,
    readyTimeout: 60_000,
  }

  if (server.auth_type === 'password') {
    const password = server.getPassword()
    if (password) config.password = password
  } else {
    const privateKey = server.getPrivateKey()
    if (privateKey) config.privateKey = privateKey
    const passphrase = server.getPassphrase()
    if (passphrase) config.passphrase = passphrase
  }

  return config
}

// ── An toàn khi ghép lệnh shell chạy qua SSH ────────────────────────────

/** Bọc giá trị trong nháy đơn cho shell POSIX: a'b → 'a'\''b' */
export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

const CONTAINER_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/
// docker logs --since/--until: timestamp (2024-01-01T10:00:00Z) hoặc tương đối (10m, 2h)
const DOCKER_TIME_PATTERN = /^[0-9A-Za-z:.+-]{1,40}$/
const PERMISSIONS_PATTERN = /^[0-7]{3,4}$/

export function assertContainerId(containerId: string): string {
  if (!CONTAINER_ID_PATTERN.test(containerId || '')) {
    throw new AppError('Container ID không hợp lệ', 400, 'VALIDATION_ERROR')
  }
  return containerId
}

function assertDockerTime(value: string, field: string): string {
  if (!DOCKER_TIME_PATTERN.test(value)) {
    throw new AppError(`Giá trị ${field} không hợp lệ`, 400, 'VALIDATION_ERROR')
  }
  return value
}

function assertPermissions(permissions: string): string {
  if (!PERMISSIONS_PATTERN.test(permissions || '')) {
    throw new AppError('Quyền phải là số octal 3–4 chữ số (vd. 755)', 400, 'VALIDATION_ERROR')
  }
  return permissions
}

function assertRemotePath(path: string): string {
  if (!path || /[\x00-\x1f\x7f]/.test(path)) {
    throw new AppError('Đường dẫn không hợp lệ', 400, 'VALIDATION_ERROR')
  }
  return path
}

const EXEC_TIMEOUT_MS = 60_000

/**
 * Chạy lệnh qua SSH.
 * - checkExitCode: exit code ≠ 0 → reject kèm output (mặc định: không kiểm tra, cho lệnh tự xử lý lỗi)
 * - Quá timeoutMs → đóng kênh và reject (tránh treo request)
 */
function execCommand(
  client: Client,
  command: string,
  options: { checkExitCode?: boolean; timeoutMs?: number } = {},
): Promise<string> {
  const { checkExitCode = false, timeoutMs = EXEC_TIMEOUT_MS } = options
  return new Promise((resolve, reject) => {
    client.exec(command, (err, stream) => {
      if (err) return reject(err)
      let output = ''
      let exitCode: number | null = null
      const timer = setTimeout(() => {
        stream.close()
        reject(new AppError(`SSH command timeout after ${timeoutMs / 1000}s`, 504, 'SSH_TIMEOUT'))
      }, timeoutMs)
      stream.on('data', (data: Buffer) => { output += data.toString() })
      stream.stderr.on('data', (data: Buffer) => { output += data.toString() })
      stream.on('exit', (code: number | null) => { exitCode = code })
      stream.on('close', () => {
        clearTimeout(timer)
        const trimmed = output.trim()
        if (checkExitCode && exitCode !== 0) {
          reject(new AppError(trimmed || `Command failed with exit code ${exitCode}`, 500, 'SSH_COMMAND_FAILED'))
        } else {
          resolve(trimmed)
        }
      })
    })
  })
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

function toResponse(server: any): SshServerResponse {
  return {
    id: server.id,
    name: server.name,
    host: server.host,
    port: server.port,
    username: server.username,
    auth_type: server.auth_type,
    has_passphrase: !!server.passphrase_encrypted,
    status: server.status,
    last_connected_at: server.last_connected_at?.toISOString() || null,
    host_key_fingerprint: server.host_key_fingerprint || null,
    created_by: server.created_by,
    created_at: server.createdAt?.toISOString() || '',
  }
}

// ─── Service ─────────────────────────────────────────────────────────────

const sshService = {
  // ── Server CRUD ──────────────────────────────────────────────────────

  async createServer(userId: string, data: CreateSshServerDTO): Promise<SshServerResponse> {
    const server = await sshRepository.create({
      name: data.name,
      host: data.host,
      port: data.port || 22,
      username: data.username,
      auth_type: data.auth_type,
      created_by: userId,
    })

    if (data.auth_type === 'password' && data.password) {
      server.setPassword(data.password)
    } else if (data.auth_type === 'key' && data.private_key) {
      server.setPrivateKey(data.private_key)
    }
    if (data.passphrase) {
      server.setPassphrase(data.passphrase)
    }

    await server.save()
    return toResponse(server)
  },

  async getServers(userId: string): Promise<SshServerResponse[]> {
    const servers = await sshRepository.findAllByUser(userId)
    return servers.map(toResponse)
  },

  async getServerById(userId: string, serverId: string): Promise<SshServerResponse> {
    const server = await sshRepository.findByIdAndUser(serverId, userId)
    if (!server) throw new NotFoundError('Server not found')
    return toResponse(server)
  },

  async updateServer(userId: string, serverId: string, data: UpdateSshServerDTO): Promise<SshServerResponse> {
    const server = await sshRepository.findByIdAndUser(serverId, userId)
    if (!server) throw new NotFoundError('Server not found')

    // Đổi host/port hoặc yêu cầu rõ ràng → quên host key cũ, ghi nhận lại ở lần kết nối sau
    if (
      data.reset_host_key ||
      (data.host && data.host !== server.host) ||
      (data.port && data.port !== server.port)
    ) {
      server.host_key_fingerprint = null
    }

    if (data.name) server.name = data.name
    if (data.host) server.host = data.host
    if (data.port) server.port = data.port
    if (data.username) server.username = data.username
    if (data.auth_type) server.auth_type = data.auth_type

    if (data.password) server.setPassword(data.password)
    if (data.private_key) server.setPrivateKey(data.private_key)
    if (data.passphrase !== undefined) {
      if (data.passphrase) server.setPassphrase(data.passphrase)
      else {
        server.passphrase_encrypted = null
        server.passphrase_iv = null
        server.passphrase_tag = null
      }
    }

    await server.save()

    const cached = connectionCache.get(serverId)
    if (cached) {
      cached.client.end()
      connectionCache.delete(serverId)
    }

    return toResponse(server)
  },

  async deleteServer(userId: string, serverId: string): Promise<void> {
    const server = await sshRepository.findByIdAndUser(serverId, userId)
    if (!server) throw new NotFoundError('Server not found')

    const cached = connectionCache.get(serverId)
    if (cached) {
      cached.client.end()
      connectionCache.delete(serverId)
    }

    await sshRepository.delete(server)
  },

  // ── Connection ───────────────────────────────────────────────────────

  async testConnection(data: TestConnectionDTO): Promise<TestConnectionResult> {
    const startTime = Date.now()
    const client = new Client()

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        client.end()
        resolve({ success: false, latencyMs: Date.now() - startTime, message: 'Connection timeout (60s). Check if SSH server is reachable and port is open.' })
      }, 60_000)

      client.on('ready', async () => {
        const latencyMs = Date.now() - startTime
        try {
          const hostname = await execCommand(client, 'hostname')
          const os = await execCommand(client, 'cat /etc/os-release | grep PRETTY_NAME | cut -d= -f2 | tr -d \'"\'')
          const uptime = await execCommand(client, 'uptime -p')
          client.end()
          clearTimeout(timeout)
          resolve({
            success: true,
            latencyMs,
            message: `Connected successfully to ${hostname}`,
            serverInfo: { hostname, os, uptime },
          })
        } catch {
          client.end()
          clearTimeout(timeout)
          resolve({ success: true, latencyMs, message: 'Connected (could not fetch server info)' })
        }
      })

      let seenFingerprint: string | null = null
      client.on('error', (err) => {
        clearTimeout(timeout)
        resolve({
          success: false,
          latencyMs: Date.now() - startTime,
          message: friendlySshError(err, seenFingerprint, data.expected_host_key),
        })
      })

      const config: ConnectConfig = {
        host: data.host,
        port: data.port || 22,
        username: data.username,
        readyTimeout: 60_000,
        hostVerifier: makeHostVerifier(data.expected_host_key, (fp) => { seenFingerprint = fp }),
      }
      if (data.auth_type === 'password') config.password = data.password
      else {
        config.privateKey = data.private_key
        if (data.passphrase) config.passphrase = data.passphrase
      }
      client.connect(config)
    })
  },

  async connect(userId: string, serverId: string): Promise<Client> {
    const cached = connectionCache.get(serverId)
    if (cached) {
      cached.lastActive = Date.now()
      return cached.client
    }

    // Nhiều request cùng lúc (UI mở nhiều panel) → dùng chung 1 lần kết nối
    const pending = pendingConnections.get(serverId)
    if (pending) return pending

    const promise = this.openConnection(userId, serverId).finally(() => {
      pendingConnections.delete(serverId)
    })
    pendingConnections.set(serverId, promise)
    return promise
  },

  async openConnection(userId: string, serverId: string): Promise<Client> {
    const server = await sshRepository.findByIdAndUser(serverId, userId)
    if (!server) throw new NotFoundError('Server not found')

    const client = new Client()
    const config = buildSshConfig(server)
    let seenFingerprint: string | null = null
    config.hostVerifier = makeHostVerifier(server.host_key_fingerprint, (fp) => { seenFingerprint = fp })

    // Kết nối đóng (mạng rớt, server restart) → bỏ khỏi cache để lần sau kết nối lại
    client.on('close', () => {
      const entry = connectionCache.get(serverId)
      if (entry && entry.client === client) connectionCache.delete(serverId)
    })

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        client.end()
        reject(new AppError('SSH connection timeout (60s). Check if SSH server is reachable.', 500, 'SSH_TIMEOUT'))
      }, 60_000)

      client.on('ready', () => {
        clearTimeout(timeout)
        server.status = 'connected'
        server.last_connected_at = new Date()
        // Lần đầu kết nối → ghi nhận host key
        if (!server.host_key_fingerprint && seenFingerprint) {
          server.host_key_fingerprint = seenFingerprint
        }
        server.save().catch((err: unknown) => console.error('Failed to save SSH server status:', err))
        connectionCache.set(serverId, { client, lastActive: Date.now() })
        resolve(client)
      })

      client.on('error', (err) => {
        clearTimeout(timeout)
        server.status = 'error'
        server.save().catch((saveErr: unknown) => console.error('Failed to save SSH server status:', saveErr))
        reject(new AppError(
          `SSH connection failed: ${friendlySshError(err, seenFingerprint, server.host_key_fingerprint)}`,
          500,
          'SSH_CONNECTION_FAILED',
        ))
      })

      client.connect(config)
    })
  },

  async disconnect(serverId: string): Promise<void> {
    const cached = connectionCache.get(serverId)
    if (cached) {
      cached.client.end()
      connectionCache.delete(serverId)
    }
    await sshRepository.updateStatus(serverId, 'disconnected')
  },

  // ── System Info ────────────────────────────────────────────────────────

  async getDiskUsage(userId: string, serverId: string): Promise<DiskUsage[]> {
    const client = await this.connect(userId, serverId)
    const output = await execCommand(client, "df -h --output=source,fstype,size,used,avail,pcent,target | grep -E '^/' || df -h")
    const lines = output.split('\n').filter(l => l.trim())

    return lines.map(line => {
      const parts = line.split(/\s+/)
      return {
        filesystem: parts[0] || '',
        type: parts[1] || '',
        size: parts[2] || '',
        used: parts[3] || '',
        available: parts[4] || '',
        usePercent: parts[5] || '',
        mounted: parts[6] || '/',
      }
    }).filter(d => d.filesystem)
  },

  async getSystemInfo(userId: string, serverId: string): Promise<SystemInfo> {
    const client = await this.connect(userId, serverId)
    const [hostname, os, uptime, memTotal, memUsed, cpuInfo] = await Promise.all([
      execCommand(client, 'hostname'),
      execCommand(client, "cat /etc/os-release | grep PRETTY_NAME | cut -d'=' -f2 | tr -d '\"'"),
      execCommand(client, 'uptime -p'),
      execCommand(client, "free -h | awk '/Mem:/ {print $2}'"),
      execCommand(client, "free -h | awk '/Mem:/ {print $3}'"),
      execCommand(client, "nproc"),
    ])

    return {
      hostname,
      os,
      uptime,
      memory: { total: memTotal, used: memUsed },
      cpuCount: parseInt(cpuInfo) || 0,
    }
  },

  // ── Docker Operations ────────────────────────────────────────────────

  async listContainers(userId: string, serverId: string): Promise<DockerContainer[]> {
    const client = await this.connect(userId, serverId)
    const output = await execCommand(client,
      `docker ps -a --format '{"id":"{{.ID}}","name":"{{.Names}}","image":"{{.Image}}","status":"{{.Status}}","state":"{{.State}}","ports":"{{.Ports}}","created":"{{.CreatedAt}}","size":"{{.Size}}"}' | jq -s '.'`
    )
    try {
      return JSON.parse(output)
    } catch {
      throw new AppError('Failed to parse container list', 500, 'DOCKER_PARSE_ERROR')
    }
  },

  async getContainerDetail(userId: string, serverId: string, containerId: string): Promise<DockerContainerDetail> {
    const client = await this.connect(userId, serverId)
    const output = await execCommand(client, `docker inspect ${shellQuote(assertContainerId(containerId))}`)
    try {
      const inspect = JSON.parse(output)[0]
      return {
        id: inspect.Id.substring(0, 12),
        fullId: inspect.Id,
        name: inspect.Name.replace(/^\//, ''),
        image: inspect.Config.Image,
        status: inspect.State.Status,
        state: inspect.State.Status,
        ports: Object.entries(inspect.NetworkSettings.Ports || {})
          .map(([k, v]: [string, any]) => v ? `${v[0].HostIp}:${v[0].HostPort}->${k}` : k)
          .join(', '),
        created: inspect.Created,
        size: 'N/A',
        cmd: inspect.Config.Cmd || [],
        env: inspect.Config.Env || [],
        mounts: (inspect.Mounts || []).map((m: any) => ({
          type: m.Type,
          source: m.Source || '',
          destination: m.Destination,
          mode: m.Mode || '',
          rw: m.RW,
        })),
        network_mode: inspect.HostConfig.NetworkMode,
        restart_count: inspect.RestartCount || 0,
        pid: inspect.State.Pid,
        ip_address: inspect.NetworkSettings.IPAddress,
        gateway: inspect.NetworkSettings.Gateway,
      }
    } catch {
      throw new AppError('Failed to inspect container', 500, 'DOCKER_INSPECT_ERROR')
    }
  },

  async startContainer(userId: string, serverId: string, containerId: string): Promise<void> {
    const client = await this.connect(userId, serverId)
    await execCommand(client, `docker start ${shellQuote(assertContainerId(containerId))}`, { checkExitCode: true })
  },

  async stopContainer(userId: string, serverId: string, containerId: string): Promise<void> {
    const client = await this.connect(userId, serverId)
    await execCommand(client, `docker stop ${shellQuote(assertContainerId(containerId))}`, { checkExitCode: true })
  },

  async restartContainer(userId: string, serverId: string, containerId: string): Promise<void> {
    const client = await this.connect(userId, serverId)
    await execCommand(client, `docker restart ${shellQuote(assertContainerId(containerId))}`, { checkExitCode: true })
  },

  async getContainerLogs(
    userId: string,
    serverId: string,
    containerId: string,
    tail: number = 100,
    since?: string,
    until?: string
  ): Promise<string> {
    const client = await this.connect(userId, serverId)
    let cmd = 'docker logs'
    const tailLines = Math.floor(Number(tail))
    if (tailLines > 0) {
      cmd += ` --tail ${tailLines}`
    }
    if (since) cmd += ` --since ${shellQuote(assertDockerTime(since, 'since'))}`
    if (until) cmd += ` --until ${shellQuote(assertDockerTime(until, 'until'))}`
    cmd += ` ${shellQuote(assertContainerId(containerId))} 2>&1`
    return execCommand(client, cmd, { checkExitCode: true })
  },

  streamContainerLogs(userId: string, serverId: string, containerId: string, tail: number = 100): Readable {
    let sshStream: any = null
    const readable = new Readable({
      read() {},
      // Trình duyệt đóng SSE → destroy() → đóng kênh SSH (dừng `docker logs -f` trên server)
      destroy(err, callback) {
        if (sshStream) {
          try { sshStream.close() } catch { /* đã đóng */ }
        }
        callback(err)
      },
    })

    this.connect(userId, serverId).then((client) => {
      const tailLines = Math.max(0, Math.floor(Number(tail)) || 0)
      client.exec(`docker logs -f --tail ${tailLines} ${shellQuote(assertContainerId(containerId))} 2>&1`, (err, stream) => {
        if (err) {
          readable.destroy(err)
          return
        }
        stream.on('data', (data: Buffer) => { readable.push(data) })
        stream.stderr.on('data', (data: Buffer) => { readable.push(data) })
        stream.on('close', () => { readable.push(null) })
        sshStream = stream
        // Client đã ngắt trước khi kênh mở xong
        if (readable.destroyed) stream.close()
        ;(readable as any)._sshStream = stream
        ;(readable as any)._sshClient = client
      })
    }).catch((err) => {
      readable.destroy(err)
    })

    return readable
  },

  // ── Filesystem Operations ────────────────────────────────────────────

  async listDirectories(userId: string, serverId: string, path: string = '/'): Promise<DirectoryEntry[]> {
    const client = await this.connect(userId, serverId)
    const output = await execCommand(client, `ls -la -- ${shellQuote(assertRemotePath(path))} 2>/dev/null || echo "PATH_NOT_FOUND"`)

    if (output === 'PATH_NOT_FOUND') {
      throw new NotFoundError(`Directory not found: ${path}`)
    }

    const lines = output.split('\n').filter(l => l.trim() && !l.startsWith('total'))
    return lines.map(line => {
      const parts = line.split(/\s+/)
      const permissions = parts[0] || ''
      const owner = parts[2] || ''
      const group = parts[3] || ''
      const size = parseInt(parts[4]) || 0
      const name = parts.slice(8).join(' ') || ''

      let type: 'file' | 'directory' | 'link' = 'file'
      if (permissions.startsWith('d')) type = 'directory'
      else if (permissions.startsWith('l')) type = 'link'

      return { name, type, permissions, owner, group, size, modified: '' }
    }).filter(e => e.name && e.name !== '.' && e.name !== '..')
  },

  async createDirectory(userId: string, serverId: string, path: string, permissions: string = '755'): Promise<void> {
    const client = await this.connect(userId, serverId)
    const quoted = shellQuote(assertRemotePath(path))
    await execCommand(client, `mkdir -p -- ${quoted} && chmod ${assertPermissions(permissions)} -- ${quoted}`, { checkExitCode: true })
  },

  async setPermissions(userId: string, serverId: string, path: string, permissions: string, recursive: boolean = false): Promise<void> {
    const client = await this.connect(userId, serverId)
    const flag = recursive ? '-R ' : ''
    await execCommand(client, `chmod ${flag}${assertPermissions(permissions)} -- ${shellQuote(assertRemotePath(path))}`, { checkExitCode: true })
  },

  // ── Password Gate Verification ───────────────────────────────────────

  async verifyServerPassword(userId: string, serverId: string, password: string): Promise<void> {
    const server = await sshRepository.findByIdAndUser(serverId, userId)
    if (!server) throw new NotFoundError('Server not found')

    if (server.auth_type === 'password') {
      const expected = server.getPassword()
      if (!expected || !safeCompare(password, expected)) {
        throw new AppError('Mật khẩu SSH của máy chủ không chính xác', 403, 'INVALID_SERVER_PASSWORD')
      }
      return
    }

    // auth_type === 'key'
    const passphrase = server.getPassphrase()
    if (passphrase) {
      if (!safeCompare(password, passphrase)) {
        throw new AppError('Passphrase của khoá SSH không chính xác', 403, 'INVALID_SERVER_PASSWORD')
      }
      return
    }

    // Nếu khoá SSH không đặt passphrase → xác thực bằng mật khẩu tài khoản quản trị
    const user = await User.findByPk(userId)
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Mật khẩu xác thực không chính xác', 403, 'INVALID_SERVER_PASSWORD')
    }
  },

  // ── Interactive PTY Terminal ─────────────────────────────────────────

  openTerminalSession(
    userId: string,
    serverId: string,
    cols: number = 80,
    rows: number = 24,
    onEvent: (evt: { type: 'session' | 'output' | 'exit' | 'error'; sessionId?: string; data?: string; message?: string }) => void,
  ): () => void {
    const sessionId = crypto.randomUUID()
    let closed = false
    let shellStream: ClientChannel | null = null

    const touchActivity = () => {
      const cached = connectionCache.get(serverId)
      if (cached) cached.lastActive = Date.now()
    }

    this.connect(userId, serverId)
      .then((client) => {
        if (closed) return
        const safeCols = Math.max(10, Math.min(500, Math.floor(Number(cols)) || 80))
        const safeRows = Math.max(5, Math.min(200, Math.floor(Number(rows)) || 24))
        client.shell(
          { term: 'xterm-256color', cols: safeCols, rows: safeRows },
          (err, stream) => {
            if (err) {
              onEvent({ type: 'error', message: err.message })
              return
            }
            if (closed) {
              try { stream.close() } catch { /* ignore */ }
              return
            }
            shellStream = stream
            activeTerminalSessions.set(sessionId, { userId, serverId, stream })
            onEvent({ type: 'session', sessionId })

            stream.on('data', (chunk: Buffer) => {
              touchActivity()
              onEvent({ type: 'output', data: chunk.toString('base64') })
            })

            stream.stderr.on('data', (chunk: Buffer) => {
              touchActivity()
              onEvent({ type: 'output', data: chunk.toString('base64') })
            })

            stream.on('close', () => {
              activeTerminalSessions.delete(sessionId)
              if (!closed) {
                onEvent({ type: 'exit' })
              }
            })
          },
        )
      })
      .catch((err: Error) => {
        if (!closed) {
          onEvent({ type: 'error', message: err.message || 'Không mở được phiên terminal' })
        }
      })

    return () => {
      closed = true
      activeTerminalSessions.delete(sessionId)
      if (shellStream) {
        try { shellStream.close() } catch { /* ignore */ }
      }
    }
  },

  sendTerminalInput(userId: string, serverId: string, sessionId: string, data: string): void {
    const session = activeTerminalSessions.get(sessionId)
    if (!session || session.userId !== userId || session.serverId !== serverId) {
      throw new NotFoundError('Phiên terminal không tồn tại hoặc đã đóng')
    }
    const cached = connectionCache.get(serverId)
    if (cached) cached.lastActive = Date.now()
    session.stream.write(data)
  },

  resizeTerminal(userId: string, serverId: string, sessionId: string, cols: number, rows: number): void {
    const session = activeTerminalSessions.get(sessionId)
    if (!session || session.userId !== userId || session.serverId !== serverId) {
      throw new NotFoundError('Phiên terminal không tồn tại hoặc đã đóng')
    }
    session.stream.setWindow(rows, cols, 0, 0)
  },
}

export default sshService
