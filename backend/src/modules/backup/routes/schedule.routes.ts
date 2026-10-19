import { Router } from 'express';
import { ScheduleController } from '../controllers/schedule.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import { createScheduleSchema, updateScheduleSchema, validateCronSchema } from '../validators/schedule.validator';

/**
 * Validation middleware (inline)
 */
const validate = (schema: any) => {
  return (req: any, res: any, next: any) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail: any) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: errors },
      });
    }

    req.body = value;
    next();
  };
};

/**
 * Schedule Routes
 * /api/schedules
 */
export const createScheduleRoutes = (): Router => {
  const router = Router();
  const controller = new ScheduleController();

  // All routes require authentication
  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  // Validate cron (before /:id)
  router.post('/validate-cron', validate(validateCronSchema), controller.validateCron);

  // CRUD
  router.get('/', controller.getAll);
  router.post('/', validate(createScheduleSchema), controller.create);
  router.get('/:id', controller.getById);
  router.put('/:id', validate(updateScheduleSchema), controller.update);
  router.delete('/:id', controller.delete);

  // Toggle
  router.patch('/:id/toggle', controller.toggle);

  // History
  router.get('/:id/history', controller.getHistory);

  return router;
};

export default createScheduleRoutes;
