import { Request, Response } from 'express';
import filesyncJobService from '../services/filesync-job.service';
import filesyncEngineService from '../services/filesync-engine.service';

interface ApiResponse {
  success: boolean;
  data?: any;
  error?: { code: string; message: string };
}

export class FileSyncJobController {
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }
      const jobs = await filesyncJobService.getAll(userId);
      res.json({ success: true, data: jobs });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }
      const job = await filesyncJobService.getById(req.params.id, userId);
      res.json({ success: true, data: job });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }
      const job = await filesyncJobService.create(req.body, userId);
      res.status(201).json({ success: true, data: job });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }
      const job = await filesyncJobService.update(req.params.id, req.body, userId);
      res.json({ success: true, data: job });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }
      await filesyncJobService.delete(req.params.id, userId);
      res.json({ success: true, data: { message: 'Job deleted' } });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  toggle = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }
      const job = await filesyncJobService.toggle(req.params.id, userId);
      res.json({ success: true, data: job });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  runSync = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const job = await filesyncJobService.getById(req.params.id, userId);

      if (filesyncEngineService.isJobRunning(job.id)) {
        res.status(409).json({
          success: false,
          error: {
            code: 'JOB_ALREADY_RUNNING',
            message: `Job "${job.name}" đang chạy, vui lòng đợi lần chạy hiện tại hoàn tất`,
          },
        });
        return;
      }

      // Trả lời ngay cho frontend (chạy ngầm hoàn toàn, client chuyển trang thoải mái không bị ngắt)
      res.json({
        success: true,
        data: {
          message: `Đã khởi động tiến trình đồng bộ cho "${job.name}"`,
          jobId: job.id,
          status: 'running',
        },
      });

      // Tiến trình chạy nền (Background processing)
      void filesyncEngineService
        .runJobSync(job, userId)
        .then(async (result) => {
          await filesyncJobService.updateSyncStatus(job.id, result.status, result.logs);
        })
        .catch(async (err) => {
          console.error(`Lỗi chạy background sync cho job ${job.id}:`, err);
          await filesyncJobService.updateSyncStatus(job.id, 'failed', [err.message]);
        });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  private handleError(res: Response, error: any): void {
    console.error('FileSyncJob error:', error);
    if (error.statusCode) {
      res.status(error.statusCode).json({ success: false, error: { code: error.code || 'ERROR', message: error.message } });
    } else {
      res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
    }
  }
}

export default new FileSyncJobController();
