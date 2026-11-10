/**
 * SSH Server Management Controller
 */

import { Request, Response } from 'express'
import sshService from '../services/ssh.service'
import { AppError } from '../../auth/types/auth.types'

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
      const rawTail = req.query.tail !== undefined ? parseInt(req.query.tail as string, 10) : -1
      const tail = Number.isNaN(rawTail) ? 100 : rawTail
      const since = req.query.since as string | undefined
      const until = req.query.until as string | undefined
      const logs = await sshService.getContainerLogs(userId, req.params.id, req.params.containerId, tail, since, until)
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

      res.setHeader('Content-Type', 'text/event-stream')
      res.setHeader('Cache-Control', 'no-cache')
      res.setHeader('Connection', 'keep-alive')
      res.setHeader('X-Accel-Buffering', 'no')

      const tail = parseInt(req.query.tail as string) || 100
      const stream = sshService.streamContainerLogs(userId, req.params.id, req.params.containerId, tail)

      stream.on('data', (chunk: Buffer) => {
        const lines = chunk.toString().split('\n').filter((l: string) => l.trim())
        lines.forEach((line: string) => {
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

      req.on('close', () => {
        stream.destroy()
      })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  // ── System Info ──────────────────────────────────────────────────────

  getDiskUsage = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const data = await sshService.getDiskUsage(userId, req.params.id)
      res.status(200).json({ success: true, data })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  getSystemInfo = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      const data = await sshService.getSystemInfo(userId, req.params.id)
      res.status(200).json({ success: true, data })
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

  // ── Password Gate Verification & Terminal ────────────────────────────

  verifyPassword = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      await sshService.verifyServerPassword(userId, req.params.id, req.body.password)
      res.status(200).json({ success: true, data: { verified: true } })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  streamTerminal = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }

      res.setHeader('Content-Type', 'text/event-stream')
      res.setHeader('Cache-Control', 'no-cache')
      res.setHeader('Connection', 'keep-alive')
      res.setHeader('X-Accel-Buffering', 'no')

      const cols = parseInt(req.query.cols as string, 10) || 80
      const rows = parseInt(req.query.rows as string, 10) || 24

      const closeSession = sshService.openTerminalSession(userId, req.params.id, cols, rows, (evt) => {
        if (res.writableEnded) return
        res.write(`data: ${JSON.stringify(evt)}\n\n`)
        if (evt.type === 'exit' || evt.type === 'error') {
          res.end()
        }
      })

      req.on('close', () => {
        closeSession()
      })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  sendTerminalInput = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      sshService.sendTerminalInput(userId, req.params.id, req.params.sessionId, req.body.data)
      res.status(200).json({ success: true })
    } catch (error) {
      this.handleError(res, error)
    }
  }

  resizeTerminal = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } })
        return
      }
      sshService.resizeTerminal(userId, req.params.id, req.params.sessionId, req.body.cols, req.body.rows)
      res.status(200).json({ success: true })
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
