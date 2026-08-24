import { Request, Response } from 'express';
import filesyncScheduleService from '../services/filesync-schedule.service';
import filesyncEngineService from '../services/filesync-engine.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

export class FileSyncScheduleController {
  /**
   * GET /api/filesync/schedules
   */
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const schedules = await filesyncScheduleService.getAll(userId);
      const response: ApiResponse = { success: true, data: schedules };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/filesync/schedules/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const schedule = await filesyncScheduleService.getById(req.params.id, userId);
      const response: ApiResponse = { success: true, data: schedule };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/filesync/schedules
   */
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const schedule = await filesyncScheduleService.create(req.body, userId);
      const response: ApiResponse = { success: true, data: schedule };
      res.status(201).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * PUT /api/filesync/schedules/:id
   */
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      const schedule = await filesyncScheduleService.update(req.params.id, req.body, userId);
      const response: ApiResponse = { success: true, data: schedule };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * DELETE /api/filesync/schedules/:id
   */
  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      await filesyncScheduleService.delete(req.params.id, userId);
      const response: ApiResponse = { success: true, data: { message: 'Schedule deleted' } };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/filesync/schedules/:id/run
   */
  runNow = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
        return;
      }

      // Get schedule to find destination
      const schedule = await filesyncScheduleService.getById(req.params.id, userId);

      // Trigger sync engine
      const result = await filesyncEngineService.runSync({
        destinationId: schedule.destination_id,
        userId,
        retryFailed: true,
      });

      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  private handleError(res: Response, error: any): void {
    console.error('FileSyncSchedule Controller error:', error);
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

export default new FileSyncScheduleController();
