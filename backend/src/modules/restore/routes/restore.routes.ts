import { Router } from 'express';
import { RestoreController } from '../controllers/restore.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import { createRestoreSchema } from '../validators/restore.validator';

const validate = (schema: any) => {
  return (req: any, res: any, next: any) => {
    const { error } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const errors = error.details.map((d: any) => ({ field: d.path.join('.'), message: d.message }));
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: errors } });
    }
    next();
  };
};

export const createRestoreRoutes = (): Router => {
  const router = Router();
  const controller = new RestoreController();

  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  router.get('/', controller.getAll);
  router.post('/', validate(createRestoreSchema), controller.create);
  router.get('/:id', controller.getById);
  router.get('/:id/progress', controller.getProgress);
  router.get('/:id/logs', controller.getLogs);
  router.post('/:id/cancel', controller.cancel);

  return router;
};

export default createRestoreRoutes;
