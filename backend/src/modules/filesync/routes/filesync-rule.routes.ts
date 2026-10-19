import { Router, Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import filesyncDestinationController from '../controllers/filesync-destination.controller';
import authMiddleware from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import { updateSyncRuleSchema } from '../validators/filesync.validator';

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

export const createFileSyncRuleRoutes = (): Router => {
  const router = Router();
  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  // Rule CRUD (standalone, not nested)
  router.put('/:id', validate(updateSyncRuleSchema), filesyncDestinationController.updateRule);
  router.delete('/:id', filesyncDestinationController.deleteRule);

  return router;
};

export default createFileSyncRuleRoutes;
