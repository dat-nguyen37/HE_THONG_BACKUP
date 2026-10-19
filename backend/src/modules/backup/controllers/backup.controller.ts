import { Request, Response } from 'express';
import backupService from '../services/backup.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

/**
 * Backup Controller
 * Xử lý HTTP requests cho backups
 */
export class BackupController {
  /**
   * POST /api/backups
   */
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const backup = await backupService.startBackup(req.body.connectionId, userId);
      const response: ApiResponse = { success: true, data: backup };
      res.status(201).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/backups
   */
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const page = Math.max(parseInt(req.query.page as string) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 20, 1), 100);
      const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
      const backups = await backupService.getAll(userId, page, limit, {
        connectionId: str(req.query.connectionId),
        status: str(req.query.status),
        search: str(req.query.search),
      });
      const response: ApiResponse = { success: true, data: backups };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/backups/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const backup = await backupService.getById(req.params.id, userId);
      const response: ApiResponse = { success: true, data: backup };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/backups/:id/progress
   */
  getProgress = async (req: Request, res: Response): Promise<void> => {
    try {
      const progress = backupService.getProgress(req.params.id);
      const response: ApiResponse = { success: true, data: progress };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/backups/:id/cancel
   */
  cancel = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      await backupService.cancelBackup(req.params.id, userId);
      const response: ApiResponse = { success: true, data: { message: 'Backup cancelled' } };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/backups/connection/:connectionId
   */
  getByConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const backups = await backupService.getRecentByConnection(req.params.connectionId, userId);
      const response: ApiResponse = { success: true, data: backups };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/backups/stats
   */
  getStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const stats = await backupService.getStats(userId);
      const response: ApiResponse = { success: true, data: stats };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * Handle errors
   */
  private handleError(res: Response, error: any): void {
    console.error('Backup error:', error);

    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: { code: error.code, message: error.message },
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
  }
}

export default new BackupController();
