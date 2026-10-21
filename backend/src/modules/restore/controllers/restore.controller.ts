import { Request, Response } from 'express';
import restoreService from '../services/restore.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

/**
 * Restore Controller
 * Xử lý HTTP requests cho restore operations
 */
export class RestoreController {
  /**
   * POST /api/restores
   */
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const restore = await restoreService.create(req.body, userId);
      const response: ApiResponse = { success: true, data: restore };
      res.status(201).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/restores
   */
  /**
   * GET /api/restores/stats
   */
  getStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }
      const data = await restoreService.getStats(userId);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const result = await restoreService.getAll(userId, page, limit);
      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/restores/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const restore = await restoreService.getById(req.params.id, userId);
      const response: ApiResponse = { success: true, data: restore };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/restores/:id/progress
   */
  getProgress = async (req: Request, res: Response): Promise<void> => {
    try {
      const progress = await restoreService.getProgress(req.params.id);
      const response: ApiResponse = { success: true, data: progress };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/restores/:id/logs
   */
  getLogs = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const logs = await restoreService.getLogs(req.params.id, userId);
      const response: ApiResponse = { success: true, data: logs };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/restores/:id/cancel
   */
  cancel = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      await restoreService.cancel(req.params.id, userId);
      const response: ApiResponse = { success: true, data: { message: 'Restore cancelled' } };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  private handleError(res: Response, error: any): void {
    console.error('Restore error:', error);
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

export default new RestoreController();
