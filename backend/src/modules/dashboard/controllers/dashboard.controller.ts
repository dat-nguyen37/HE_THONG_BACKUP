import { Request, Response } from 'express';
import dashboardService from '../services/dashboard.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

export class DashboardController {
  getOverview = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const data = await dashboardService.getOverview(userId);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getRecentActivity = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const limit = parseInt(req.query.limit as string) || 10;
      const data = await dashboardService.getRecentActivity(userId, limit);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getStorageByConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const data = await dashboardService.getStorageByConnection(userId);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getStorageByTime = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const days = parseInt(req.query.days as string) || 7;
      const data = await dashboardService.getStorageByTime(userId, days);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getHealthSummary = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const data = await dashboardService.getHealthSummary(userId);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getInsights = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const days = parseInt(req.query.days as string) || 14;
      const data = await dashboardService.getInsights(userId, days);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  private handleError(res: Response, error: any): void {
    console.error('Dashboard error:', error);
    if (error instanceof AppError) { res.status(error.statusCode).json({ success: false, error: { code: error.code, message: error.message } }); return; }
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

export default new DashboardController();
