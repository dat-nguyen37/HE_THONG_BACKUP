/**
 * SSH Server Management Routes
 */

import { Router, Request, Response, NextFunction } from 'express'
import Joi from 'joi'
import sshController from '../controllers/ssh.controller'
import authMiddleware from '../../../middlewares/auth.middleware'
import roleMiddleware from '../../../middlewares/role.middleware'
import {
  createSshServerSchema,
  updateSshServerSchema,
  testConnectionSchema,
  createDirectorySchema,
  setPermissionsSchema,
  verifyServerPasswordSchema,
  terminalInputSchema,
  terminalResizeSchema,
} from '../validators/ssh.validator'
import { validateBody as validate } from '../../../middlewares/validate.middleware';


export const createSshRoutes = (): Router => {
  const router = Router()

  // All routes require authentication
  router.use(authMiddleware.requireAuth)
  // SSH chạy lệnh trên server từ xa → chỉ admin
  router.use(roleMiddleware.requireAdmin)

  // ── Server CRUD ──────────────────────────────────────────────────────
  router.post('/servers', validate(createSshServerSchema), sshController.createServer)
  router.get('/servers', sshController.getServers)
  router.get('/servers/:id', sshController.getServer)
  router.put('/servers/:id', validate(updateSshServerSchema), sshController.updateServer)
  router.delete('/servers/:id', sshController.deleteServer)

  // ── Connection ───────────────────────────────────────────────────────
  router.post('/servers/test', validate(testConnectionSchema), sshController.testConnection)
  router.post('/servers/:id/connect', sshController.connect)

  // ── Docker Containers ────────────────────────────────────────────────
  router.get('/servers/:id/containers', sshController.listContainers)
  router.get('/servers/:id/containers/:containerId', sshController.getContainerDetail)
  router.post('/servers/:id/containers/:containerId/start', sshController.startContainer)
  router.post('/servers/:id/containers/:containerId/stop', sshController.stopContainer)
  router.post('/servers/:id/containers/:containerId/restart', sshController.restartContainer)
  router.get('/servers/:id/containers/:containerId/logs', sshController.getContainerLogs)
  router.get('/servers/:id/containers/:containerId/logs/stream', sshController.streamContainerLogs)

  // ── System Info ──────────────────────────────────────────────────────
  router.get('/servers/:id/disk', sshController.getDiskUsage)
  router.get('/servers/:id/system-info', sshController.getSystemInfo)

  // ── Filesystem ───────────────────────────────────────────────────────
  router.get('/servers/:id/filesystem/list', sshController.listDirectories)
  router.post('/servers/:id/filesystem/mkdir', validate(createDirectorySchema), sshController.createDirectory)
  router.post('/servers/:id/filesystem/chmod', validate(setPermissionsSchema), sshController.setPermissions)

  // ── Password Gate & Terminal ─────────────────────────────────────────
  router.post('/servers/:id/verify-password', validate(verifyServerPasswordSchema), sshController.verifyPassword)
  router.get('/servers/:id/terminal/stream', sshController.streamTerminal)
  router.post('/servers/:id/terminal/:sessionId/input', validate(terminalInputSchema), sshController.sendTerminalInput)
  router.post('/servers/:id/terminal/:sessionId/resize', validate(terminalResizeSchema), sshController.resizeTerminal)

  return router
}

export default createSshRoutes
