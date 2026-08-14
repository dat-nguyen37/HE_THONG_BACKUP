/**
 * SSH Server Management Service
 * Core service for SSH connections and Docker operations
 */

import { Client, ConnectConfig } from 'ssh2'
import { Readable } from 'stream'
import SshServer from '../database/models/SshServer'
import { AppError, NotFoundError } from '../types/auth.types'
import {
  CreateSshServerDTO, UpdateSshServerDTO, SshServerResponse,
  TestConnectionDTO, TestConnectionResult,
  DockerContainer, DockerContainerDetail,
  DirectoryEntry, DiskUsage, SystemInfo,
} from '../types/ssh.types'

// ─── SSH Connection Cache ────────────────────────────────────────────────

const connectionCache = new Map<string, { client: Client; lastActive: number }>()
const IDLE_TIMEOUT = 5 * 60 * 1000 // 5 minutes

setInterval(() => {
  const now = Date.now()
  for (const [serverId, conn] of connectionCache) {
    if (now - conn.lastActive > IDLE_TIMEOUT) {
      conn.client.end()
      connectionCache.delete(serverId)
      SshServer.update({ status: 'disconnected' }, { where: { id: serverId } }).catch(() => {})
    }
  }
}, 60_000)

// ─── Helpers ─────────────────────────────────────────────────────────────

function buildSshConfig(server: SshServer): ConnectConfig {
  const config: ConnectConfig = {
    host: server.host,
    port: server.port,
    username: server.username,
    readyTimeout: 60_000, // 60 seconds for slow connections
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

function execCommand(client: Client, command: string): Promise<string> {
  return new Promise((resolve, reject) => {
    client.exec(command, (err, stream) => {
      if (err) return reject(err)
      let output = ''
      stream.on('data', (data: Buffer) => { output += data.toString() })
      stream.stderr.on('data', (data: Buffer) => { output += data.toString() })
      stream.on('close', () => resolve(output.trim()))
    })
  })
}

function toResponse(server: SshServer): SshServerResponse {
  return {
    id: server.id,
    name: server.name,
    host: server.host,
    port: server.port,
    username: server.username,
    auth_type: server.auth_type,
    status: server.status,
    last_connected_at: server.last_connected_at?.toISOString() || null,
    created_by: server.created_by,
    created_at: server.createdAt?.toISOString() || '',
  }
}

// ─── Service ─────────────────────────────────────────────────────────────

const sshService = {
  // ── Server CRUD ──────────────────────────────────────────────────────

  async createServer(userId: string, data: CreateSshServerDTO): Promise<SshServerResponse> {
    const server = await SshServer.create({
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
    const servers = await SshServer.findAll({
      where: { created_by: userId },
      order: [['createdAt', 'DESC']],
    })
    return servers.map(toResponse)
  },

  async getServerById(userId: string, serverId: string): Promise<SshServerResponse> {
    const server = await SshServer.findOne({
      where: { id: serverId, created_by: userId },
    })
    if (!server) throw new NotFoundError('Server not found')
    return toResponse(server)
  },

  async updateServer(userId: string, serverId: string, data: UpdateSshServerDTO): Promise<SshServerResponse> {
    const server = await SshServer.findOne({
      where: { id: serverId, created_by: userId },
    })
    if (!server) throw new NotFoundError('Server not found')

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
    const server = await SshServer.findOne({
      where: { id: serverId, created_by: userId },
    })
    if (!server) throw new NotFoundError('Server not found')

    const cached = connectionCache.get(serverId)
    if (cached) {
      cached.client.end()
      connectionCache.delete(serverId)
    }

    await server.destroy()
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

      client.on('error', (err) => {
        clearTimeout(timeout)
        resolve({ success: false, latencyMs: Date.now() - startTime, message: err.message })
      })

      const config: ConnectConfig = {
        host: data.host,
        port: data.port || 22,
        username: data.username,
        readyTimeout: 60_000,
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

    const server = await SshServer.findOne({
      where: { id: serverId, created_by: userId },
    })
    if (!server) throw new NotFoundError('Server not found')

    const client = new Client()
    const config = buildSshConfig(server)

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        client.end()
        reject(new AppError('SSH connection timeout (60s). Check if SSH server is reachable.', 500, 'SSH_TIMEOUT'))
      }, 60_000)

      client.on('ready', () => {
        clearTimeout(timeout)
        server.status = 'connected'
        server.last_connected_at = new Date()
        server.save()
        connectionCache.set(serverId, { client, lastActive: Date.now() })
        resolve(client)
      })

      client.on('error', async (err) => {
        clearTimeout(timeout)
        server.status = 'error'
        await server.save()
        reject(new AppError(`SSH connection failed: ${err.message}`, 500, 'SSH_CONNECTION_FAILED'))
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
    await SshServer.update({ status: 'disconnected' }, { where: { id: serverId } })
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
    const output = await execCommand(client, `docker inspect ${containerId}`)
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
    await execCommand(client, `docker start ${containerId}`)
  },

  async stopContainer(userId: string, serverId: string, containerId: string): Promise<void> {
    const client = await this.connect(userId, serverId)
    await execCommand(client, `docker stop ${containerId}`)
  },

  async restartContainer(userId: string, serverId: string, containerId: string): Promise<void> {
    const client = await this.connect(userId, serverId)
    await execCommand(client, `docker restart ${containerId}`)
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
    // tail = -1 means "all logs"
    if (tail > 0) {
      cmd += ` --tail ${tail}`
    }
    if (since) cmd += ` --since ${since}`
    if (until) cmd += ` --until ${until}`
    cmd += ` ${containerId} 2>&1`
    return execCommand(client, cmd)
  },

  streamContainerLogs(userId: string, serverId: string, containerId: string, tail: number = 100): Readable {
    const readable = new Readable({ read() {} })

    this.connect(userId, serverId).then((client) => {
      client.exec(`docker logs -f --tail ${tail} ${containerId} 2>&1`, (err, stream) => {
        if (err) {
          readable.destroy(err)
          return
        }
        stream.on('data', (data: Buffer) => { readable.push(data) })
        stream.stderr.on('data', (data: Buffer) => { readable.push(data) })
        stream.on('close', () => { readable.push(null) })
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
    const output = await execCommand(client, `ls -la ${path} 2>/dev/null || echo "PATH_NOT_FOUND"`)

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
    await execCommand(client, `mkdir -p ${path} && chmod ${permissions} ${path}`)
  },

  async setPermissions(userId: string, serverId: string, path: string, permissions: string, recursive: boolean = false): Promise<void> {
    const client = await this.connect(userId, serverId)
    const flag = recursive ? '-R' : ''
    await execCommand(client, `chmod ${flag} ${permissions} ${path}`)
  },
}

export default sshService
