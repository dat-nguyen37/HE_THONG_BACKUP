import { Request, Response } from 'express';
import filesyncSourceService from '../services/filesync-source.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

export class FileSyncSourceController {
  /**
   * GET /api/filesync/sources
   */
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const sources = await filesyncSourceService.getAll(userId);
      const response: ApiResponse = { success: true, data: sources };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/filesync/sources/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const source = await filesyncSourceService.getById(req.params.id, userId);
      const response: ApiResponse = { success: true, data: source };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/filesync/sources
   */
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const source = await filesyncSourceService.create(req.body, userId);
      const response: ApiResponse = { success: true, data: source };
      res.status(201).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * PUT /api/filesync/sources/:id
   */
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const source = await filesyncSourceService.update(req.params.id, req.body, userId);
      const response: ApiResponse = { success: true, data: source };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * DELETE /api/filesync/sources/:id
   */
  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      await filesyncSourceService.delete(req.params.id, userId);
      const response: ApiResponse = { success: true, data: { message: 'Source deleted' } };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/filesync/sources/test
   */
  testConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      const result = await filesyncSourceService.testConnection(req.body, userId);
      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  private handleError(res: Response, error: any): void {
    console.error('FileSyncSource Controller error:', error);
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

export default new FileSyncSourceController();
