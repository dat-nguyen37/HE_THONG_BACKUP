import { Router } from 'express';
import filesyncJobController from '../controllers/filesync-job.controller';
import authMiddleware from '../../../middlewares/auth.middleware';

export const createFileSyncJobRoutes = (): Router => {
  const router = Router();
  router.use(authMiddleware.requireAuth);

  // Job history
  router.get('/', filesyncJobController.getAll);
  router.get('/:id', filesyncJobController.getById);
  router.get('/destination/:destinationId', filesyncJobController.getByDestination);

  return router;
};

export default createFileSyncJobRoutes;
