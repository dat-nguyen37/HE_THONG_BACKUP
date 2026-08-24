import { Request, Response } from 'express';
import filesyncDestinationService from '../services/filesync-destination.service';
import filesyncEngineService from '../services/filesync-engine.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

export class FileSyncDestinationController {
  /**
   * GET /api/filesync/destinations
   */
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const destinations = await filesyncDestinationService.getAll(userId);
      const response: ApiResponse = { success: true, data: destinations };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/filesync/destinations/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const destination = await filesyncDestinationService.getById(req.params.id, userId);
      const response: ApiResponse = { success: true, data: destination };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/filesync/destinations
   */
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const destination = await filesyncDestinationService.create(req.body, userId);
      const response: ApiResponse = { success: true, data: destination };
      res.status(201).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * PUT /api/filesync/destinations/:id
   */
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const destination = await filesyncDestinationService.update(req.params.id, req.body, userId);
      const response: ApiResponse = { success: true, data: destination };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * DELETE /api/filesync/destinations/:id
   */
  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      await filesyncDestinationService.delete(req.params.id, userId);
      const response: ApiResponse = { success: true, data: { message: 'Destination deleted' } };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/filesync/destinations/test
   */
  testConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await filesyncDestinationService.testConnection(req.body);
      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/filesync/destinations/:id/disk
   */
  getDiskSpace = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const diskSpace = await filesyncDestinationService.getDiskSpace(req.params.id, userId);
      const response: ApiResponse = { success: true, data: diskSpace };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/filesync/destinations/:id/rules
   */
  getRules = async (req: Request, res: Response): Promise<void> => {
    try {
      const rules = await filesyncDestinationService.getRules(req.params.id);
      const response: ApiResponse = { success: true, data: rules };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/filesync/destinations/:id/rules
   */
  createRule = async (req: Request, res: Response): Promise<void> => {
    try {
      const rule = await filesyncDestinationService.createRule(req.params.id, req.body);
      const response: ApiResponse = { success: true, data: rule };
      res.status(201).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * PUT /api/filesync/rules/:id
   */
  updateRule = async (req: Request, res: Response): Promise<void> => {
    try {
      const rule = await filesyncDestinationService.updateRule(req.params.id, req.body);
      const response: ApiResponse = { success: true, data: rule };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * DELETE /api/filesync/rules/:id
   */
  deleteRule = async (req: Request, res: Response): Promise<void> => {
    try {
      await filesyncDestinationService.deleteRule(req.params.id);
      const response: ApiResponse = { success: true, data: { message: 'Rule deleted' } };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/filesync/destinations/:id/sync
   */
  sync = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const result = await filesyncEngineService.runSync({
        destinationId: req.params.id,
        userId,
        retryFailed: true,
      });

      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/filesync/destinations/:id/sync/preview
   */
  syncPreview = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const result = await filesyncEngineService.previewSync({
        destinationId: req.params.id,
        userId,
      });

      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  private handleError(res: Response, error: any): void {
    console.error('FileSyncDestination Controller error:', error);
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

export default new FileSyncDestinationController();
