import { Router } from 'express';
import { RetentionController } from '../controllers/retention.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import { createRetentionSchema, updateRetentionSchema } from '../validators/retention.validator';
import { validateBody } from '../../../middlewares/validate.middleware';

export const createRetentionRoutes = (): Router => {
  const router = Router();
  const controller = new RetentionController();

  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  router.get('/', controller.getAll);
  router.post('/', validateBody(createRetentionSchema), controller.create);
  router.post('/execute', controller.execute);
  router.get('/:id', controller.getById);
  router.put('/:id', validateBody(updateRetentionSchema), controller.update);
  router.patch('/:id/toggle', controller.toggle);
  router.delete('/:id', controller.delete);

  return router;
};

export default createRetentionRoutes;
