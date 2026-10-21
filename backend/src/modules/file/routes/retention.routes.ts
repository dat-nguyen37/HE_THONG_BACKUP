import { Router } from 'express';
import { RetentionController } from '../controllers/retention.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import { createRetentionSchema, updateRetentionSchema } from '../validators/retention.validator';
import { validateBody } from '../../../middlewares/validate.middleware';
import type { Schema } from 'joi';

// Giữ nguyên req.body gốc (route cũ chưa gán value) — xem ROADMAP nợ kỹ thuật
const validate = (schema: Schema) => validateBody(schema, { assign: false });

export const createRetentionRoutes = (): Router => {
  const router = Router();
  const controller = new RetentionController();

  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  router.get('/', controller.getAll);
  router.post('/', validate(createRetentionSchema), controller.create);
  router.post('/execute', controller.execute);
  router.get('/:id', controller.getById);
  router.put('/:id', validate(updateRetentionSchema), controller.update);
  router.patch('/:id/toggle', controller.toggle);
  router.delete('/:id', controller.delete);

  return router;
};

export default createRetentionRoutes;
