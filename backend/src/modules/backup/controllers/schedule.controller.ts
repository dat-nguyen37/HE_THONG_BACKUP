import { Request, Response } from "express";
import scheduleService from "../services/schedule.service";
import { ApiResponse, AppError } from "../../auth/types/auth.types";
import {
  parseCronExpression,
  describeCronExpression,
} from "../services/cron.service";

/**
 * Schedule Controller
 * Xử lý HTTP requests cho backup schedules
 */
export class ScheduleController {
  /**
   * GET /api/schedules
   */
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res
          .status(401)
          .json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          });
        return;
      }

      const page = req.query.page
        ? parseInt(req.query.page as string, 10)
        : undefined;
      const limit = req.query.limit
        ? parseInt(req.query.limit as string, 10)
        : undefined;
      const schedules = await scheduleService.getAll(userId, page, limit);
      const response: ApiResponse = {
        success: true,
        data: page && limit ? schedules : schedules.items,
      };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/schedules/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res
          .status(401)
          .json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          });
        return;
      }

      const schedule = await scheduleService.getById(req.params.id, userId);
      const response: ApiResponse = { success: true, data: schedule };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/schedules
   */
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res
          .status(401)
          .json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          });
        return;
      }

      const schedule = await scheduleService.create(req.body, userId);
      const response: ApiResponse = { success: true, data: schedule };
      res.status(201).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * PUT /api/schedules/:id
   */
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res
          .status(401)
          .json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          });
        return;
      }

      const schedule = await scheduleService.update(
        req.params.id,
        req.body,
        userId,
      );
      const response: ApiResponse = { success: true, data: schedule };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * PATCH /api/schedules/:id/toggle
   */
  toggle = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res
          .status(401)
          .json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          });
        return;
      }

      const schedule = await scheduleService.toggle(req.params.id, userId);
      const response: ApiResponse = { success: true, data: schedule };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * DELETE /api/schedules/:id
   */
  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res
          .status(401)
          .json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          });
        return;
      }

      await scheduleService.delete(req.params.id, userId);
      const response: ApiResponse = {
        success: true,
        data: { message: "Schedule deleted successfully" },
      };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/schedules/:id/history
   */
  getHistory = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res
          .status(401)
          .json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          });
        return;
      }

      const schedule = await scheduleService.getById(req.params.id, userId);
      if (!schedule.connectionId) {
        res.status(400).json({ success: false, error: { code: 'INVALID_SCHEDULE', message: 'Schedule has no connection' } });
        return;
      }
      const history = await scheduleService.getHistory(
        schedule.connectionId,
        userId,
      );
      const response: ApiResponse = { success: true, data: history };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/schedules/validate-cron
   */
  validateCron = async (req: Request, res: Response): Promise<void> => {
    try {
      const { cronExpression } = req.body;
      const parsed = parseCronExpression(cronExpression);
      const description = parsed.valid
        ? describeCronExpression(cronExpression)
        : "";

      const response: ApiResponse = {
        success: true,
        data: {
          valid: parsed.valid,
          error: parsed.error,
          description,
        },
      };
      res.status(200).json(response);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /**
   * Handle errors
   */
  private handleError(res: Response, error: any): void {
    console.error("Schedule error:", error);

    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: { code: error.code, message: error.message },
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
  }
}

export default new ScheduleController();
