import { Router } from 'express';
import { ConnectionController } from '../controllers/connection.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';
import {
  createConnectionSchema,
  updateConnectionSchema,
  testConnectionSchema,
} from '../validators/connection.validator';
import { validateBody as validate } from '../../../middlewares/validate.middleware';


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
