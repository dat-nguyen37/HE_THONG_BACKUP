import { Router } from 'express';
import { ConnectionController } from '../controllers/connection.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import {
  createConnectionSchema,
  updateConnectionSchema,
  testConnectionSchema,
} from '../validators/connection.validator';

/**
 * Validation middleware (inline since we don't have a shared one)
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
 * Connection Routes
 * /api/connections
 */
export const createConnectionRoutes = (): Router => {
  const router = Router();
  const controller = new ConnectionController();

  // All routes require authentication
  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  // Stats & Health (must be before /:id)
  router.get('/stats', controller.getStats);
  router.get('/health', controller.getHealth);

  // Test new connection (before /:id routes)
  router.post('/test-new', validate(testConnectionSchema), controller.testNewConnection);

  // CRUD
  router.get('/', controller.getAll);
  router.post('/', validate(createConnectionSchema), controller.create);
  router.get('/:id', controller.getById);
  router.put('/:id', validate(updateConnectionSchema), controller.update);
  router.delete('/:id', controller.delete);

  // Test existing connection
  router.post('/:id/test', controller.testConnection);

  return router;
};

export default createConnectionRoutes;
