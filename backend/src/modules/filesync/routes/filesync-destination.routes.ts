import { Router, Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import filesyncDestinationController from '../controllers/filesync-destination.controller';
import authMiddleware from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import {
  createDestinationSchema,
  updateDestinationSchema,
  testDestinationConnectionSchema,
  createSyncRuleSchema,
  updateSyncRuleSchema,
} from '../validators/filesync.validator';

const validate = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const errors = error.details.map((d: any) => ({ field: d.path.join('.'), message: d.message }));
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: errors } });
      return;
    }
    req.body = value;
    next();
  };
};

export const createFileSyncDestinationRoutes = (): Router => {
  const router = Router();
  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  // Destination CRUD
  router.post('/', validate(createDestinationSchema), filesyncDestinationController.create);
  router.get('/', filesyncDestinationController.getAll);
  router.get('/:id', filesyncDestinationController.getById);
  router.put('/:id', validate(updateDestinationSchema), filesyncDestinationController.update);
  router.delete('/:id', filesyncDestinationController.delete);

  // Test connection
  router.post('/test', validate(testDestinationConnectionSchema), filesyncDestinationController.testConnection);

  // Disk space
  router.get('/:id/disk', filesyncDestinationController.getDiskSpace);

  // Rules (nested under destination)
  router.get('/:id/rules', filesyncDestinationController.getRules);
  router.post('/:id/rules', validate(createSyncRuleSchema), filesyncDestinationController.createRule);

  // Sync
  router.post('/:id/sync', filesyncDestinationController.sync);
  router.post('/:id/sync/preview', filesyncDestinationController.syncPreview);

  return router;
};

export default createFileSyncDestinationRoutes;
