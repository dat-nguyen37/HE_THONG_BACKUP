import { Request, Response } from 'express';
import filesyncJobService from '../services/filesync-job.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

export class FileSyncJobController {
  /**
   * GET /api/filesync/jobs
   */
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await filesyncJobService.getAll(userId, { page, limit });
      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/filesync/jobs/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const job = await filesyncJobService.getById(req.params.id);
      const response: ApiResponse = { success: true, data: job };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/filesync/jobs/destination/:destinationId
   */
  getByDestination = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await filesyncJobService.getByDestination(req.params.destinationId, { page, limit });
      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  private handleError(res: Response, error: any): void {
    console.error('FileSyncJob Controller error:', error);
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

export default new FileSyncJobController();
