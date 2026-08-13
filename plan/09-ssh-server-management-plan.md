# 09 - SSH Server Management Module

> Quản lý server Ubuntu qua SSH trực tiếp từ web interface.
> Thay vì phải SSH vào terminal thủ công, admin có thể xem/start/stop/restart containers, xem logs, quản lý volumes ngay trên web.

---

## Overview

**Mục tiêu:** Tạo module cho phép quản lý Docker containers trên remote Ubuntu servers qua SSH.

**Chức năng chính:**
1. Cấu hình kết nối SSH (IP, port, username, password/key)
2. Liệt kê containers đang chạy/dừng trên server
3. Start/Stop/Restart containers
4. Xem logs container (fetch one-time + realtime stream)
5. Xem port mappings của từng container
6. Tạo thư mục volume + cấp quyền

**Tech Stack:**
- Backend: `ssh2` library (Node.js SSH client)
- Frontend: React module mới `modules/servers/`
- Realtime logs: Server-Sent Events (SSE)
- Docker management: Chạy docker commands qua SSH (không cần Docker socket)

---

## Architecture

```
┌─────────┐     ┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│ Web UI  │────▶│ Backend API │────▶│ SSH (ssh2)   │────▶│ Ubuntu      │
│ React   │     │ Express     │     │ Connection   │     │ + Docker    │
└─────────┘     └─────────────┘     └──────────────┘     └─────────────┘
```

Backend KHÔNG cài Docker library - chạy docker commands qua SSH tunnel.
SSH connections được cache trong memory, auto-disconnect sau 5 phút idle.

---

## Database Schema

### Table: `ssh_servers`

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Primary key |
| name | VARCHAR(255) | Tên server (VD: "Production Server") |
| host | VARCHAR(255) | IP hoặc hostname |
| port | INTEGER | SSH port (default 22) |
| username | VARCHAR(255) | SSH username |
| auth_type | ENUM('password', 'key') | Phương thức xác thực |
| password | TEXT (encrypted) | Password (AES-256-GCM, nullable) |
| private_key | TEXT (encrypted) | Private key content (AES-256-GCM, nullable) |
| passphrase | TEXT (encrypted) | Key passphrase (nullable) |
| status | ENUM('connected', 'disconnected', 'error') | Trạng thái kết nối |
| last_connected_at | TIMESTAMP | Lần kết nối cuối |
| created_by | UUID (FK → users) | User tạo |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

## Backend

### Dependencies

```bash
cd backend && npm install ssh2 && npm install -D @types/ssh2
```

### Files cần tạo

```
backend/src/
  types/
    ssh.types.ts              ← Request/Response types
  database/models/
    SshServer.ts              ← Sequelize model
  validators/
    ssh.validator.ts          ← Joi validation schemas
  services/
    ssh.service.ts            ← Core: SSH connection + Docker operations
  controllers/
    ssh.controller.ts         ← HTTP handlers
  routes/
    ssh.routes.ts             ← API routes
```

### Files cần sửa

```
backend/src/
  database/models/index.ts    ← Register SshServer model
  index.ts                    ← Register SSH routes
```

---

### Types: `ssh.types.ts`

```typescript
// ─── Request DTOs ───────────────────────────────────────────────────────

export interface CreateSshServerDTO {
  name: string
  host: string
  port: number          // default 22
  username: string
  auth_type: 'password' | 'key'
  password?: string     // required if auth_type = 'password'
  private_key?: string  // required if auth_type = 'key'
  passphrase?: string   // optional
}

export interface UpdateSshServerDTO {
  name?: string
  host?: string
  port?: number
  username?: string
  auth_type?: 'password' | 'key'
  password?: string
  private_key?: string
  passphrase?: string
}

// ─── Response DTOs ──────────────────────────────────────────────────────

export interface SshServerResponse {
  id: string
  name: string
  host: string
  port: number
  username: string
  auth_type: 'password' | 'key'
  status: 'connected' | 'disconnected' | 'error'
  last_connected_at: string | null
  created_by: string
  created_at: string
  // KHÔNG trả password/private_key về frontend
}

export interface TestConnectionDTO {
  host: string
  port: number
  username: string
  auth_type: 'password' | 'key'
  password?: string
  private_key?: string
  passphrase?: string
}

export interface TestConnectionResult {
  success: boolean
  latencyMs: number
  message: string
  serverInfo?: {
    hostname: string
    os: string
    uptime: number
  }
}

// ─── Docker Types ───────────────────────────────────────────────────────

export interface DockerContainer {
  id: string           // container ID (short)
  fullId: string       // full container ID
  name: string
  image: string
  status: string       // "Up 2 hours", "Exited (0) 3 days ago"
  state: 'running' | 'exited' | 'created' | 'paused' | 'restarting'
  ports: string        // "0.0.0.0:8080->80/tcp"
  created: string      // timestamp
  size: string         // virtual size
}

export interface DockerContainerDetail extends DockerContainer {
  cmd: string[]
  env: string[]
  mounts: DockerMount[]
  network_mode: string
  restart_count: number
  pid: string
  ip_address: string
  gateway: string
}

export interface DockerMount {
  type: 'bind' | 'volume' | 'tmpfs'
  source: string
  destination: string
  mode: string
  rw: boolean
}

// ─── Filesystem Types ───────────────────────────────────────────────────

export interface DirectoryEntry {
  name: string
  type: 'file' | 'directory' | 'link'
  permissions: string   // "drwxr-xr-x"
  owner: string
  group: string
  size: number
  modified: string
}

export interface CreateDirectoryDTO {
  path: string
  permissions?: string  // "755", "777", etc.
}

export interface SetPermissionsDTO {
  path: string
  permissions: string   // "755", "644", etc.
  recursive?: boolean
}
```

---

### Model: `SshServer.ts`

```typescript
import { DataTypes, Model, Optional } from 'sequelize'
import sequelize from '../config'
import encryptionService from '../../services/encryption.service'

interface SshServerAttributes {
  id: string
  name: string
  host: string
  port: number
  username: string
  auth_type: 'password' | 'key'
  password_encrypted: string | null
  password_iv: string | null
  password_tag: string | null
  private_key_encrypted: string | null
  private_key_iv: string | null
  private_key_tag: string | null
  passphrase_encrypted: string | null
  passphrase_iv: string | null
  passphrase_tag: string | null
  status: 'connected' | 'disconnected' | 'error'
  last_connected_at: Date | null
  created_by: string
  createdAt?: Date
  updatedAt?: Date
}

type SshServerCreationAttributes = Optional<SshServerAttributes,
  'id' | 'status' | 'last_connected_at' | 'createdAt' | 'updatedAt'
>

class SshServer extends Model<SshServerAttributes, SshServerCreationAttributes>
  implements SshServerAttributes {
  declare id: string
  declare name: string
  declare host: string
  declare port: number
  declare username: string
  declare auth_type: 'password' | 'key'
  declare password_encrypted: string | null
  declare password_iv: string | null
  declare password_tag: string | null
  declare private_key_encrypted: string | null
  declare private_key_iv: string | null
  declare private_key_tag: string | null
  declare passphrase_encrypted: string | null
  declare passphrase_iv: string | null
  declare passphrase_tag: string | null
  declare status: 'connected' | 'disconnected' | 'error'
  declare last_connected_at: Date | null
  declare created_by: string
  declare readonly createdAt: Date
  declare readonly updatedAt: Date

  // Helper: encrypt và lưu password
  setPassword(plainPassword: string) {
    const { encrypted, iv, tag } = encryptionService.encrypt(plainPassword)
    this.password_encrypted = encrypted
    this.password_iv = iv
    this.password_tag = tag
  }

  // Helper: decrypt password
  getPassword(): string | null {
    if (!this.password_encrypted || !this.password_iv || !this.password_tag) return null
    return encryptionService.decrypt(this.password_encrypted, this.password_iv, this.password_tag)
  }

  // Helper: encrypt và lưu private key
  setPrivateKey(plainKey: string) {
    const { encrypted, iv, tag } = encryptionService.encrypt(plainKey)
    this.private_key_encrypted = encrypted
    this.private_key_iv = iv
    this.private_key_tag = tag
  }

  // Helper: decrypt private key
  getPrivateKey(): string | null {
    if (!this.private_key_encrypted || !this.private_key_iv || !this.private_key_tag) return null
    return encryptionService.decrypt(this.private_key_encrypted, this.private_key_iv, this.private_key_tag)
  }

  // Helper: encrypt và lưu passphrase
  setPassphrase(plainPassphrase: string) {
    const { encrypted, iv, tag } = encryptionService.encrypt(plainPassphrase)
    this.passphrase_encrypted = encrypted
    this.passphrase_iv = iv
    this.passphrase_tag = tag
  }

  // Helper: decrypt passphrase
  getPassphrase(): string | null {
    if (!this.passphrase_encrypted || !this.passphrase_iv || !this.passphrase_tag) return null
    return encryptionService.decrypt(this.passphrase_encrypted, this.passphrase_iv, this.passphrase_tag)
  }
}

SshServer.init({
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  host: { type: DataTypes.STRING(255), allowNull: false },
  port: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 22 },
  username: { type: DataTypes.STRING(255), allowNull: false },
  auth_type: { type: DataTypes.ENUM('password', 'key'), allowNull: false, defaultValue: 'password' },
  password_encrypted: { type: DataTypes.TEXT, allowNull: true },
  password_iv: { type: DataTypes.STRING(255), allowNull: true },
  password_tag: { type: DataTypes.STRING(255), allowNull: true },
  private_key_encrypted: { type: DataTypes.TEXT, allowNull: true },
  private_key_iv: { type: DataTypes.STRING(255), allowNull: true },
  private_key_tag: { type: DataTypes.STRING(255), allowNull: true },
  passphrase_encrypted: { type: DataTypes.TEXT, allowNull: true },
  passphrase_iv: { type: DataTypes.STRING(255), allowNull: true },
  passphrase_tag: { type: DataTypes.STRING(255), allowNull: true },
  status: { type: DataTypes.ENUM('connected', 'disconnected', 'error'), defaultValue: 'disconnected' },
  last_connected_at: { type: DataTypes.DATE, allowNull: true },
  created_by: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
}, {
  sequelize,
  modelName: 'SshServer',
  tableName: 'ssh_servers',
  timestamps: true,
  indexes: [
    { fields: ['created_by'] },
    { fields: ['host', 'port'], unique: true },
  ],
})

export default SshServer
```

---

### Validator: `ssh.validator.ts`

```typescript
import Joi from 'joi'

export const createSshServerSchema = Joi.object({
  name: Joi.string().min(1).max(255).required()
    .messages({ 'any.required': 'Server name is required' }),
  host: Joi.string().min(1).max(255).required()
    .messages({ 'any.required': 'Host is required' }),
  port: Joi.number().integer().min(1).max(65535).default(22),
  username: Joi.string().min(1).max(255).required()
    .messages({ 'any.required': 'Username is required' }),
  auth_type: Joi.string().valid('password', 'key').required()
    .messages({ 'any.required': 'Auth type is required' }),
  password: Joi.string().when('auth_type', {
    is: 'password',
    then: Joi.required().messages({ 'any.required': 'Password is required for password auth' }),
    otherwise: Joi.optional().allow(null, ''),
  }),
  private_key: Joi.string().when('auth_type', {
    is: 'key',
    then: Joi.required().messages({ 'any.required': 'Private key is required for key auth' }),
    otherwise: Joi.optional().allow(null, ''),
  }),
  passphrase: Joi.string().optional().allow(null, ''),
})

export const updateSshServerSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  host: Joi.string().min(1).max(255),
  port: Joi.number().integer().min(1).max(65535),
  username: Joi.string().min(1).max(255),
  auth_type: Joi.string().valid('password', 'key'),
  password: Joi.string().optional().allow(null, ''),
  private_key: Joi.string().optional().allow(null, ''),
  passphrase: Joi.string().optional().allow(null, ''),
}).min(1)

export const testConnectionSchema = Joi.object({
  host: Joi.string().min(1).max(255).required(),
  port: Joi.number().integer().min(1).max(65535).default(22),
  username: Joi.string().min(1).max(255).required(),
  auth_type: Joi.string().valid('password', 'key').required(),
  password: Joi.string().optional().allow(null, ''),
  private_key: Joi.string().optional().allow(null, ''),
  passphrase: Joi.string().optional().allow(null, ''),
})

export const createDirectorySchema = Joi.object({
  path: Joi.string().min(1).required()
    .messages({ 'any.required': 'Directory path is required' }),
  permissions: Joi.string().pattern(/^[0-7]{3,4}$/).default('755'),
})

export const setPermissionsSchema = Joi.object({
  path: Joi.string().min(1).required(),
  permissions: Joi.string().pattern(/^[0-7]{3,4}$/).required(),
  recursive: Joi.boolean().default(false),
})
```

---

### Service: `ssh.service.ts`

```typescript
import { Client, ConnectConfig } from 'ssh2'
import { Readable } from 'stream'
import SshServer from '../database/models/SshServer'
import { AppError, NotFoundError } from '../types/auth.types'
import encryptionService from './encryption.service'
import {
  CreateSshServerDTO, UpdateSshServerDTO, SshServerResponse,
  TestConnectionDTO, TestConnectionResult,
  DockerContainer, DockerContainerDetail,
  DirectoryEntry,
} from '../types/ssh.types'

// ─── SSH Connection Cache ────────────────────────────────────────────────

const connectionCache = new Map<string, { client: Client; lastActive: number }>()
const IDLE_TIMEOUT = 5 * 60 * 1000 // 5 minutes

// Cleanup idle connections every minute
setInterval(() => {
  const now = Date.now()
  for (const [serverId, conn] of connectionCache) {
    if (now - conn.lastActive > IDLE_TIMEOUT) {
      conn.client.end()
      connectionCache.delete(serverId)
      // Update DB status
      SshServer.update({ status: 'disconnected' }, { where: { id: serverId } }).catch(() => {})
    }
  }
}, 60_000)

// ─── Helper: Build SSH Config ────────────────────────────────────────────

function buildSshConfig(server: SshServer): ConnectConfig {
  const config: ConnectConfig = {
    host: server.host,
    port: server.port,
    username: server.username,
    readyTimeout: 10_000,
  }

  if (server.auth_type === 'password') {
    config.password = server.getPassword()
  } else {
    config.privateKey = server.getPrivateKey()
    const passphrase = server.getPassphrase()
    if (passphrase) config.passphrase = passphrase
  }

  return config
}

// ─── Helper: Execute Command via SSH ─────────────────────────────────────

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

// ─── Helper: To Response DTO ─────────────────────────────────────────────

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

    // Encrypt credentials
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

    // Update fields
    if (data.name) server.name = data.name
    if (data.host) server.host = data.host
    if (data.port) server.port = data.port
    if (data.username) server.username = data.username
    if (data.auth_type) server.auth_type = data.auth_type

    // Update credentials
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

    // Disconnect cached connection (reconnect with new creds)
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

    // Disconnect if cached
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

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        client.end()
        resolve({ success: false, latencyMs: 10_000, message: 'Connection timeout (10s)' })
      }, 10_000)

      client.on('ready', async () => {
        const latencyMs = Date.now() - startTime
        try {
          const hostname = await execCommand(client, 'hostname')
          const os = await execCommand(client, 'cat /etc/os-release | grep PRETTY_NAME | cut -d= -f2 | tr -d "\\"')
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

      // Connect
      const config: ConnectConfig = {
        host: data.host,
        port: data.port || 22,
        username: data.username,
        readyTimeout: 10_000,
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
    // Check cached
    const cached = connectionCache.get(serverId)
    if (cached) {
      cached.lastActive = Date.now()
      return cached.client
    }

    // Get from DB
    const server = await SshServer.findOne({
      where: { id: serverId, created_by: userId },
    })
    if (!server) throw new NotFoundError('Server not found')

    // Connect
    const client = new Client()
    const config = buildSshConfig(server)

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        client.end()
        reject(new AppError('SSH connection timeout', 500, 'SSH_TIMEOUT'))
      }, 15_000)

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

  // ── Docker Operations ────────────────────────────────────────────────

  async listContainers(userId: string, serverId: string): Promise<DockerContainer[]> {
    const client = await this.connect(userId, serverId)
    const output = await execCommand(client, [
      'docker ps -a --format \'{"id":"{{.ID}}","name":"{{.Names}}","image":"{{.Image}}","status":"{{.Status}}","state":"{{.State}}","ports":"{{.Ports}}","created":"{{.CreatedAt}}","size":"{{.Size}}"}\'',
      ' | jq -s \'.\'',
    ].join(' '))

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

  async getContainerLogs(userId: string, serverId: string, containerId: string, tail: number = 100): Promise<string> {
    const client = await this.connect(userId, serverId)
    return execCommand(client, `docker logs --tail ${tail} ${containerId} 2>&1`)
  },

  streamContainerLogs(userId: string, serverId: string, containerId: string, tail: number = 100): Readable {
    // Returns a readable stream for SSE
    // Implementation connects via SSH and streams docker logs -f
    const readable = new Readable({ read() {} })

    this.connect(userId, serverId).then((client) => {
      client.exec(`docker logs -f --tail ${tail} ${containerId} 2>&1`, (err, stream) => {
        if (err) {
          readable.destroy(err)
          return
        }
        stream.on('data', (data: Buffer) => {
          readable.push(data)
        })
        stream.stderr.on('data', (data: Buffer) => {
          readable.push(data)
        })
        stream.on('close', () => {
          readable.push(null)
        })
        // Store stream reference for cleanup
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
```

---

### Controller: `ssh.controller.ts`

```typescript
import { Request, Response } from 'express'
import sshService from '../services/ssh.service'
import { AppError } from '../types/auth.types'

class SshController {
  // ── Server CRUD ──────────────────────────────────────────────────────

  createServer = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const server = await sshService.createServer(userId, req.body)
      res.status(201).json({ success: true, data: server })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  getServers = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const servers = await sshService.getServers(userId)
      res.status(200).json({ success: true, data: servers })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  getServer = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const server = await sshService.getServerById(userId, req.params.id)
      res.status(200).json({ success: true, data: server })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  updateServer = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const server = await sshService.updateServer(userId, req.params.id, req.body)
      res.status(200).json({ success: true, data: server })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  deleteServer = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      await sshService.deleteServer(userId, req.params.id)
      res.status(200).json({ success: true, data: { message: 'Server deleted' } })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  // ── Connection ───────────────────────────────────────────────────────

  testConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await sshService.testConnection(req.body)
      res.status(200).json({ success: true, data: result })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  connect = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      await sshService.connect(userId, req.params.id)
      res.status(200).json({ success: true, data: { message: 'Connected' } })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  // ── Docker Containers ────────────────────────────────────────────────

  listContainers = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const containers = await sshService.listContainers(userId, req.params.id)
      res.status(200).json({ success: true, data: containers })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  getContainerDetail = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const detail = await sshService.getContainerDetail(userId, req.params.id, req.params.containerId)
      res.status(200).json({ success: true, data: detail })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  startContainer = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      await sshService.startContainer(userId, req.params.id, req.params.containerId)
      res.status(200).json({ success: true, data: { message: 'Container started' } })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  stopContainer = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      await sshService.stopContainer(userId, req.params.id, req.params.containerId)
      res.status(200).json({ success: true, data: { message: 'Container stopped' } })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  restartContainer = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      await sshService.restartContainer(userId, req.params.id, req.params.containerId)
      res.status(200).json({ success: true, data: { message: 'Container restarted' } })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  getContainerLogs = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const tail = parseInt(req.query.tail as string) || 100
      const logs = await sshService.getContainerLogs(userId, req.params.id, req.params.containerId, tail)
      res.status(200).json({ success: true, data: { logs } })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  streamContainerLogs = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }

      // SSE headers
      res.setHeader('Content-Type', 'text/event-stream')
      res.setHeader('Cache-Control', 'no-cache')
      res.setHeader('Connection', 'keep-alive')
      res.setHeader('X-Accel-Buffering', 'no')

      const tail = parseInt(req.query.tail as string) || 100
      const stream = sshService.streamContainerLogs(userId, req.params.id, req.params.containerId, tail)

      stream.on('data', (chunk: Buffer) => {
        const lines = chunk.toString().split('\n').filter(l => l.trim())
        lines.forEach(line => {
          res.write(`data: ${JSON.stringify({ message: line, timestamp: new Date().toISOString() })}\n\n`)
        })
      })

      stream.on('error', (err: Error) => {
        res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`)
        res.end()
      })

      stream.on('end', () => {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`)
        res.end()
      })

      // Cleanup on client disconnect
      req.on('close', () => {
        stream.destroy()
      })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  // ── Filesystem ───────────────────────────────────────────────────────

  listDirectories = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const path = (req.query.path as string) || '/'
      const entries = await sshService.listDirectories(userId, req.params.id, path)
      res.status(200).json({ success: true, data: entries })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  createDirectory = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      await sshService.createDirectory(userId, req.params.id, req.body.path, req.body.permissions)
      res.status(201).json({ success: true, data: { message: 'Directory created' } })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  setPermissions = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      await sshService.setPermissions(userId, req.params.id, req.body.path, req.body.permissions, req.body.recursive)
      res.status(200).json({ success: true, data: { message: 'Permissions updated' } })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  // ── Error Handler ────────────────────────────────────────────────────

  private handleError(res: Response, error: any): void {
    console.error('SSH Controller error:', error)
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: { code: error.code, message: error.message },
      })
      return
    }
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    })
  }
}

export default new SshController()
```

---

### Routes: `ssh.routes.ts`

```typescript
import { Router, Request, Response, NextFunction } from 'express'
import Joi from 'joi'
import sshController from '../controllers/ssh.controller'
import authMiddleware from '../middlewares/auth.middleware'
import {
  createSshServerSchema,
  updateSshServerSchema,
  testConnectionSchema,
  createDirectorySchema,
  setPermissionsSchema,
} from '../validators/ssh.validator'

const validate = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true })
    if (error) {
      const errors = error.details.map((d: any) => ({ field: d.path.join('.'), message: d.message }))
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: errors } })
      return
    }
    req.body = value
    next()
  }
}

export const createSshRoutes = (): Router => {
  const router = Router()
  router.use(authMiddleware.requireAuth)

  // Server CRUD
  router.post('/servers', validate(createSshServerSchema), sshController.createServer)
  router.get('/servers', sshController.getServers)
  router.get('/servers/:id', sshController.getServer)
  router.put('/servers/:id', validate(updateSshServerSchema), sshController.updateServer)
  router.delete('/servers/:id', sshController.deleteServer)

  // Connection
  router.post('/servers/test', validate(testConnectionSchema), sshController.testConnection)
  router.post('/servers/:id/connect', sshController.connect)

  // Docker Containers
  router.get('/servers/:id/containers', sshController.listContainers)
  router.get('/servers/:id/containers/:containerId', sshController.getContainerDetail)
  router.post('/servers/:id/containers/:containerId/start', sshController.startContainer)
  router.post('/servers/:id/containers/:containerId/stop', sshController.stopContainer)
  router.post('/servers/:id/containers/:containerId/restart', sshController.restartContainer)
  router.get('/servers/:id/containers/:containerId/logs', sshController.getContainerLogs)
  router.get('/servers/:id/containers/:containerId/logs/stream', sshController.streamContainerLogs)

  // Filesystem
  router.get('/servers/:id/filesystem/list', sshController.listDirectories)
  router.post('/servers/:id/filesystem/mkdir', validate(createDirectorySchema), sshController.createDirectory)
  router.post('/servers/:id/filesystem/chmod', validate(setPermissionsSchema), sshController.setPermissions)

  return router
}

export default createSshRoutes
```

---

### Register in `backend/src/index.ts`

```typescript
import { createSshRoutes } from './routes/ssh.routes'

// Trong API Routes section:
app.use('/api/ssh', createSshRoutes())
```

### Register Model in `backend/src/database/models/index.ts`

```typescript
import SshServer from './SshServer'

// Add to exports and default export
```

---

## Frontend

### Module Structure

```
frontend/src/modules/servers/
  pages/
    ServersPage.tsx           - Danh sách servers + form thêm
    ServerDetailPage.tsx      - Containers + volumes
  components/
    ServerCard.tsx            - Card server
    ServerFormModal.tsx       - Form thêm/sửa server
    ContainerList.tsx         - Bảng containers
    ContainerRow.tsx          - Row container + actions
    ContainerDetailModal.tsx  - Chi tiết container
    ContainerLogsModal.tsx    - Logs (fetch + stream)
    VolumeManager.tsx         - Quản lý directories
  types/
    index.ts                  - SSH types
  hooks/
    useSshServers.ts          - Hook server CRUD
    useContainers.ts          - Hook container ops
```

### Frontend Routes (App.tsx)

```
/servers         - ServersPage
/servers/:id     - ServerDetailPage
```

### Frontend API: `services/sshApi.ts`

```typescript
export const sshApi = {
  // Server CRUD
  createServer, getServers, getServer, updateServer, deleteServer,
  testConnection, connect,

  // Containers
  listContainers, getContainerDetail,
  startContainer, stopContainer, restartContainer,
  getContainerLogs, streamContainerLogs (EventSource/SSE),

  // Filesystem
  listDirectories, createDirectory, setPermissions,
}
```

---

## Implementation Phases

### Phase 1: Backend Foundation
1. ✅ Install `ssh2` + `@types/ssh2`
2. Create `SshServer` model
3. Register model in `index.ts`
4. Create `ssh.types.ts`
5. Create `ssh.validator.ts`
6. Create `ssh.service.ts` (SSH connection + server CRUD)
7. Create `ssh.controller.ts`
8. Create `ssh.routes.ts`
9. Register routes in `index.ts`

### Phase 2: Docker Operations
1. Implement `listContainers()` - `docker ps -a --format json`
2. Implement `getContainerDetail()` - `docker inspect`
3. Implement `startContainer()`, `stopContainer()`, `restartContainer()`
4. Implement `getContainerLogs()` - `docker logs --tail`
5. Implement SSE streaming `streamContainerLogs()`
6. Implement filesystem operations (mkdir, chmod, list)

### Phase 3: Frontend - Server Management
1. Create `sshApi.ts`
2. Create `ServersPage.tsx`
3. Create `ServerCard.tsx`
4. Create `ServerFormModal.tsx`
5. Update `App.tsx`

### Phase 4: Frontend - Container Management
1. Create `ServerDetailPage.tsx`
2. Create `ContainerList.tsx` + `ContainerRow.tsx`
3. Create `ContainerDetailModal.tsx`
4. Create `ContainerLogsModal.tsx` (SSE)
5. Create `VolumeManager.tsx`

---

## Dependencies

```bash
# Backend only
cd backend && npm install ssh2 && npm install -D @types/ssh2
```

Frontend: Không cần thêm dependencies.

---

## Security Considerations

- SSH passwords/private keys được encrypt AES-256-GCM trước khi lưu DB
- Credentials KHÔNG bao giờ được return qua API response
- SSH connections cache trong memory, auto-disconnect sau 5 phút idle
- Tất cả endpoints yêu cầu authentication (JWT)
- Test connection endpoint không lưu credentials, chỉ dùng để verify

---

## Verification Checklist

- [ ] Tạo SSH server config → Test connection thành công
- [ ] List containers → Hiển thị danh sách trên UI
- [ ] Start/Stop/Restart container → State thay đổi
- [ ] View logs fetch → Hiển thị logs
- [ ] Stream logs SSE → Logs realtime
- [ ] Create directory → Tạo thư mục trên server
- [ ] Set permissions → Thay đổi quyền
- [ ] SSH key auth → Kết nối bằng private key
- [ ] Auto disconnect → Connection timeout sau 5 phút
