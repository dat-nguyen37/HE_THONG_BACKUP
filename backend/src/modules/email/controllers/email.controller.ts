import { Request, Response, NextFunction } from "express";
import emailConfigService from "../services/email-config.service";
import emailRecipientService from "../services/email-recipient.service";
import notificationService from "../services/notification.service";
import emailService from "../services/email.service";

/**
 * Email Controller
 * Xử lý HTTP requests cho email notification settings
 */
export class EmailController {
  // ============================================
  // Email Config (SMTP) Handlers
  // ============================================

  /**
   * GET /api/settings/email
   * Lấy cấu hình SMTP
   */
  getEmailConfig = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user?.userId;
      const config = await emailConfigService.getByUserId(userId);

      res.json({
        success: true,
        data: config,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PUT /api/settings/email
   * Tạo hoặc cập nhật cấu hình SMTP
   */
  updateEmailConfig = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const userId = (req as any).user?.userId;
      const config = await emailConfigService.upsert(req.body, userId);

      res.json({
        success: true,
        data: config,
        message: "SMTP configuration saved successfully",
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /api/settings/email
   * Xóa cấu hình SMTP
   */
  deleteEmailConfig = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const userId = (req as any).user?.userId;
      await emailConfigService.delete(userId);

      res.json({
        success: true,
        message: "SMTP configuration deleted",
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/settings/email/test
   * Gửi email test
   */
  testEmail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user?.userId;
      const { recipientEmail } = req.body;

      const result = await emailService.sendTestEmail(userId, recipientEmail);

      res.json({
        success: result.success,
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };

  // ============================================
  // Email Recipient Handlers
  // ============================================

  /**
   * GET /api/settings/recipients
   * Lấy danh sách người nhận
   */
  getRecipients = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user?.userId;
      const recipients = await emailRecipientService.getAll(userId);

      res.json({
        success: true,
        data: recipients,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/settings/recipients/:id
   * Lấy chi tiết người nhận
   */
  getRecipientById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const userId = (req as any).user?.userId;
      const { id } = req.params;
      const recipient = await emailRecipientService.getById(id, userId);

      res.json({
        success: true,
        data: recipient,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/settings/recipients
   * Thêm người nhận mới
   */
  createRecipient = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const userId = (req as any).user?.userId;
      const recipient = await emailRecipientService.create(req.body, userId);

      res.status(201).json({
        success: true,
        data: recipient,
        message: "Recipient added successfully",
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PUT /api/settings/recipients/:id
   * Cập nhật người nhận
   */
  updateRecipient = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const userId = (req as any).user?.userId;
      const { id } = req.params;
      const recipient = await emailRecipientService.update(
        id,
        req.body,
        userId,
      );

      res.json({
        success: true,
        data: recipient,
        message: "Recipient updated successfully",
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/settings/recipients/:id/toggle
   * Bật/tắt người nhận
   */
  toggleRecipient = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const userId = (req as any).user?.userId;
      const { id } = req.params;
      const recipient = await emailRecipientService.toggle(id, userId);

      res.json({
        success: true,
        data: recipient,
        message: `Recipient ${recipient.isActive ? "activated" : "deactivated"}`,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /api/settings/recipients/:id
   * Xóa người nhận
   */
  deleteRecipient = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const userId = (req as any).user?.userId;
      const { id } = req.params;
      await emailRecipientService.delete(id, userId);

      res.json({
        success: true,
        message: "Recipient deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  };

  // ============================================
  // Notification Preference Handlers
  // ============================================

  /**
   * GET /api/settings/notifications
   * Lấy tùy chọn thông báo
   */
  getNotificationPreferences = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const userId = (req as any).user?.userId;
      const prefs = await notificationService.getPreferences(userId);

      res.json({
        success: true,
        data: prefs,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PUT /api/settings/notifications
   * Cập nhật tùy chọn thông báo
   */
  updateNotificationPreferences = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const userId = (req as any).user?.userId;
      const prefs = await notificationService.updatePreferences(
        userId,
        req.body,
      );

      res.json({
        success: true,
        data: prefs,
        message: "Notification preferences updated",
      });
    } catch (error) {
      next(error);
    }
  };
}

export default new EmailController();
