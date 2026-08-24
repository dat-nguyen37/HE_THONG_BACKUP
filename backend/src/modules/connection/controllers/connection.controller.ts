import { Request, Response } from 'express';
import connectionService from '../services/connection.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

/**
 * Connection Controller
 * Xử lý HTTP requests cho database connections
 */
export class ConnectionController {
  /**
   * GET /api/connections
   */
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const connections = await connectionService.getAll(userId);
      const response: ApiResponse = { success: true, data: connections };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/connections/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const connection = await connectionService.getById(req.params.id, userId);
      const response: ApiResponse = { success: true, data: connection };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/connections
   */
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const connection = await connectionService.create(req.body, userId);
      const response: ApiResponse = { success: true, data: connection };
      res.status(201).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * PUT /api/connections/:id
   */
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const connection = await connectionService.update(req.params.id, req.body, userId);
      const response: ApiResponse = { success: true, data: connection };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * DELETE /api/connections/:id
   */
  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      await connectionService.delete(req.params.id, userId);
      const response: ApiResponse = { success: true, data: { message: 'Connection deleted successfully' } };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/connections/:id/test
   */
  testConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const result = await connectionService.testConnection(req.params.id, userId);
      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/connections/test-new
   */
  testNewConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await connectionService.testNewConnection(req.body);
      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/connections/stats
   */
  getStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const stats = await connectionService.getStats(userId);
      const response: ApiResponse = { success: true, data: stats };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/connections/health
   */
  getHealth = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const health = await connectionService.getHealth(userId);
      const response: ApiResponse = { success: true, data: health };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * Handle errors
   */
  private handleError(res: Response, error: any): void {
    console.error('Connection error:', error);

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

export default new ConnectionController();
