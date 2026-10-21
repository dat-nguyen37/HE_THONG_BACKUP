import { Request, Response } from 'express';
import retentionService from '../services/retention.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

export class RetentionController {
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 10));
      const data = await retentionService.getAll(userId, page, limit);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const data = await retentionService.getById(req.params.id, userId);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const data = await retentionService.create(req.body, userId);
      res.status(201).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const data = await retentionService.update(req.params.id, req.body, userId);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  toggle = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const data = await retentionService.toggle(req.params.id, userId);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      await retentionService.delete(req.params.id, userId);
      res.status(200).json({ success: true, data: { message: 'Retention config deleted' } } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  execute = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const results = await retentionService.executeRetention(userId);
      res.status(200).json({ success: true, data: results } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  private handleError(res: Response, error: any): void {
    console.error('Retention error:', error);
    if (error instanceof AppError) { res.status(error.statusCode).json({ success: false, error: { code: error.code, message: error.message } }); return; }
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

export default new RetentionController();
