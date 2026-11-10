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

  // Stream tiến trình qua SSE (Server-Sent Events) - realtime siêu nhẹ
  router.get('/:id/stream', (req: any, res: any) => {
    try {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');

      const sendUpdate = async () => {
        try {
          const run = await filesyncRunService.getById(req.params.id, req.user.userId);
          if (res.writableEnded) return;
          res.write(`data: ${JSON.stringify(run)}\n\n`);
          if (run.status !== 'running') {
            res.end();
          }
        } catch (err: any) {
          if (!res.writableEnded) {
            res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
            res.end();
          }
        }
      };

      // Gửi ngay trạng thái ban đầu từ RAM
      void sendUpdate();

      // Cứ mỗi 1 giây push một gói tin tiến trình từ RAM xuống trình duyệt
      const interval = setInterval(() => {
        void sendUpdate();
      }, 1000);

      req.on('close', () => {
        clearInterval(interval);
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { code: 'ERROR', message: error.message } });
    }
  });

  return router;
};

export default createFileSyncRunRoutes;
