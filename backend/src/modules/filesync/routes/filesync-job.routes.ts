import { Router } from 'express';
import { FileSyncJobController } from '../controllers/filesync-job.controller';
import authMiddleware from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';

export function createFileSyncJobRoutes(): Router {
  const router = Router();
  const controller = new FileSyncJobController();

  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.delete);
  router.patch('/:id/toggle', controller.toggle);
  router.post('/:id/sync', controller.runSync);

  return router;
}
