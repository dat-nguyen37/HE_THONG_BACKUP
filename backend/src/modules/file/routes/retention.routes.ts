import { Router } from 'express';
import { RetentionController } from '../controllers/retention.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import { createRetentionSchema, updateRetentionSchema } from '../validators/retention.validator';

const validate = (schema: any) => (req: any, res: any, next: any) => {
  const { error } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    const errors = error.details.map((d: any) => ({ field: d.path.join('.'), message: d.message }));
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: errors } });
  }
  next();
};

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
