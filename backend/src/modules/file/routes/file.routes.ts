import { Router } from 'express';
import { FileController } from '../controllers/file.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';

export const createFileRoutes = (): Router => {
  const router = Router();
  const controller = new FileController();

  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  router.get('/stats', controller.getStats);
  router.get('/directories', controller.getDirectories);
  router.get('/connection/:connectionId/files', controller.getFilesByConnection);
  router.get('/tree', controller.getTree);
  router.post('/retention', controller.applyRetention);
  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.get('/:id/download', controller.download);
  router.delete('/:id', controller.delete);
  router.delete('/connection/:connectionId', controller.deleteByConnection);

  return router;
};

export default createFileRoutes;
