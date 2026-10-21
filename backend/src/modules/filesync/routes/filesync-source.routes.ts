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
import { validateBody as validate } from '../../../middlewares/validate.middleware';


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
