import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

export const createDashboardRoutes = (): Router => {
  const router = Router();
  const controller = new DashboardController();

  router.use(authMiddleware.requireAuth);

  router.get('/overview', controller.getOverview);
  router.get('/recent-activity', controller.getRecentActivity);
  router.get('/storage-by-connection', controller.getStorageByConnection);
  router.get('/storage-by-time', controller.getStorageByTime);
  router.get('/health', controller.getHealthSummary);
  router.get('/insights', controller.getInsights);

  return router;
};

export default createDashboardRoutes;
