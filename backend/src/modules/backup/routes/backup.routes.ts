import { Router } from 'express';
import { BackupController } from '../controllers/backup.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import { createBackupSchema } from '../validators/backup.validator';
import { validateBody as validate } from '../../../middlewares/validate.middleware';


/**
 * Backup Routes
 * /api/backups
 */
export const createBackupRoutes = (): Router => {
  const router = Router();
  const controller = new BackupController();

  // All routes require authentication
  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  // Stats (before /:id)
  router.get('/stats', controller.getStats);

  // Recent by connection (before /:id)
  router.get('/connection/:connectionId', controller.getByConnection);

  // CRUD
  router.get('/', controller.getAll);
  router.post('/', validate(createBackupSchema), controller.create);
  router.get('/:id', controller.getById);
  router.get('/:id/progress', controller.getProgress);
  router.post('/:id/cancel', controller.cancel);

  return router;
};

export default createBackupRoutes;
