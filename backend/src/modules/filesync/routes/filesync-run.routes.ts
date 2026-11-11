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

      let cachedMeta: any = null;
      let lastVersion = -2;
      let isSending = false;
      let idleTicks = 0;

      const sendUpdate = async () => {
        if (isSending || res.writableEnded) return;
        isSending = true;
        try {
          const update = await filesyncRunService.getStreamUpdate(
            req.params.id,
            req.user.userId,
            cachedMeta,
            lastVersion,
          );
          cachedMeta = update.runMeta;

          if (res.writableEnded) return;
          if (!update.changed) {
            idleTicks++;
            if (idleTicks >= 15) {
              idleTicks = 0;
              res.write(': keepalive\n\n');
            }
            return;
          }

          idleTicks = 0;
          lastVersion = update.version;
          res.write(`data: ${JSON.stringify(update.data)}\n\n`);
          if (update.data?.status !== 'running') {
            clearInterval(interval);
            res.end();
          }
        } catch (err: any) {
          clearInterval(interval);
          if (!res.writableEnded) {
            res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
            res.end();
          }
        } finally {
          isSending = false;
        }
      };

      // Cứ mỗi 1 giây push gói tin tiến trình nhẹ từ RAM xuống trình duyệt (chỉ gửi khi có thay đổi)
      const interval = setInterval(() => {
        void sendUpdate();
      }, 1000);

      // Gửi ngay trạng thái ban đầu từ RAM
      void sendUpdate();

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
