import { Router } from 'express';
import { RestoreController } from '../controllers/restore.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import { createRestoreSchema } from '../validators/restore.validator';
import { validateBody } from '../../../middlewares/validate.middleware';

export const createRestoreRoutes = (): Router => {
  const router = Router();
  const controller = new RestoreController();

  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  router.get('/', controller.getAll);
  router.get('/stats', controller.getStats);
  router.post('/', validateBody(createRestoreSchema), controller.create);
  router.get('/:id', controller.getById);
  router.get('/:id/progress', controller.getProgress);
  router.get('/:id/logs', controller.getLogs);
  router.post('/:id/cancel', controller.cancel);

  return router;
};

export default createRestoreRoutes;
