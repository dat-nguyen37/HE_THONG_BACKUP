import { Router, Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import filesyncSourceController from '../controllers/filesync-source.controller';
import authMiddleware from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import {
  createCloudSourceSchema,
  updateCloudSourceSchema,
  testSourceConnectionSchema,
} from '../validators/filesync.validator';

const validate = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const errors = error.details.map((d: any) => ({ field: d.path.join('.'), message: d.message }));
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: errors[0]?.message || 'Dữ liệu không hợp lệ', details: errors } });
      return;
    }
    req.body = value;
    next();
  };
};

export const createFileSyncSourceRoutes = (): Router => {
  const router = Router();
  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  // CRUD
  router.post('/', validate(createCloudSourceSchema), filesyncSourceController.create);
  router.get('/', filesyncSourceController.getAll);
  router.get('/:id', filesyncSourceController.getById);
  router.put('/:id', validate(updateCloudSourceSchema), filesyncSourceController.update);
  router.delete('/:id', filesyncSourceController.delete);

  // Test connection
  router.post('/test', validate(testSourceConnectionSchema), filesyncSourceController.testConnection);

  return router;
};

export default createFileSyncSourceRoutes;
