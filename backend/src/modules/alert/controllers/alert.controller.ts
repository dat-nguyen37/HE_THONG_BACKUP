import { Request, Response } from "express";
import alertService from "../services/alert.service";

/**
 * Alert Controller
 */
export class AlertController {
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } });
        return;
      }
      const unreadOnly = req.query.unread === "true";
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const severity = req.query.severity as string;
      const result = await alertService.getAll(userId, { unreadOnly, page, limit, severity });
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: error.message } });
    }
  };

  getStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } });
        return;
      }
      const data = await alertService.getStats(userId);
      res.json({ success: true, data });
    } catch (error: any) {
      console.error("❌ Alert stats error:", error);
      res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: "Không lấy được thống kê cảnh báo" } });
    }
  };

  getUnreadCount = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } });
        return;
      }
      const count = await alertService.getUnreadCount(userId);
      res.json({ success: true, data: { count } });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: error.message } });
    }
  };

  markAsRead = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } });
        return;
      }
      await alertService.markAsRead(req.params.id, userId);
      res.json({ success: true, message: "Alert marked as read" });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: error.message } });
    }
  };

  markAllAsRead = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } });
        return;
      }
      await alertService.markAllAsRead(userId);
      res.json({ success: true, message: "All alerts marked as read" });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: error.message } });
    }
  };

  dismiss = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } });
        return;
      }
      await alertService.dismiss(req.params.id, userId);
      res.json({ success: true, message: "Alert dismissed" });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: error.message } });
    }
  };
}

export default new AlertController();
