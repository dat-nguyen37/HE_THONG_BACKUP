import { Router, Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import filesyncScheduleController from '../controllers/filesync-schedule.controller';
import authMiddleware from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import {
  createScheduleSchema,
  updateScheduleSchema,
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

export const createFileSyncScheduleRoutes = (): Router => {
  const router = Router();
  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  // CRUD
  router.post('/', validate(createScheduleSchema), filesyncScheduleController.create);
  router.get('/', filesyncScheduleController.getAll);
  router.get('/:id', filesyncScheduleController.getById);
  router.put('/:id', validate(updateScheduleSchema), filesyncScheduleController.update);
  router.delete('/:id', filesyncScheduleController.delete);

  // Run now
  router.post('/:id/run', filesyncScheduleController.runNow);

  return router;
};

export default createFileSyncScheduleRoutes;
