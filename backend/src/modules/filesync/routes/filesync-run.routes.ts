import { Router } from 'express';
import filesyncRunService from '../services/filesync-run.service';
import authMiddleware from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';

export const createFileSyncRunRoutes = (): Router => {
  const router = Router();
  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  // Run history
  router.get('/', async (req: any, res: any) => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }
      const query = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
      };
      const result = await filesyncRunService.getAll(userId, query);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { code: 'ERROR', message: error.message } });
    }
  });

  router.get('/:id', async (req: any, res: any) => {
    try {
      const run = await filesyncRunService.getById(req.params.id, req.user.userId);
      res.json({ success: true, data: run });
    } catch (error: any) {
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { code: error?.code || 'ERROR', message: error.message } });
    }
  });

  return router;
};

export default createFileSyncRunRoutes;
