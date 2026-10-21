import { Router } from "express";
import { EmailController } from "../controllers/email.controller";
import { authMiddleware } from "../../../middlewares/auth.middleware";
import roleMiddleware from "../../../middlewares/role.middleware";
import {
  createEmailConfigSchema,
  updateEmailConfigSchema,
  createEmailRecipientSchema,
  updateEmailRecipientSchema,
  updateNotificationPreferenceSchema,
  testEmailSchema,
} from "../validators/email.validator";
import { validateBody } from '../../../middlewares/validate.middleware';
import type { Schema } from 'joi';

/**
 * Email Routes
 * API endpoints cho email notification settings
 */

// Giữ nguyên req.body gốc (route cũ chưa gán value) — xem ROADMAP nợ kỹ thuật
const validate = (schema: Schema) => validateBody(schema, { assign: false });

export const createEmailRoutes = (): Router => {
  const router = Router();
  const controller = new EmailController();

  // All routes require authentication
  router.use(authMiddleware.requireAuth);
  // Viewer chỉ được đọc; ghi/xoá cần admin
  router.use(roleMiddleware.requireWriteAccess);

  // ============================================
  // Email Config (SMTP) Routes
  // ============================================
  router.get("/email", controller.getEmailConfig);
  router.put(
    "/email",
    validate(updateEmailConfigSchema),
    controller.updateEmailConfig,
  );
  router.delete("/email", controller.deleteEmailConfig);
  router.post(
    "/email/test",
    validate(testEmailSchema),
    controller.testEmail,
  );

  // ============================================
  // Email Recipient Routes
  // ============================================
  router.get("/recipients", controller.getRecipients);
  router.get("/recipients/:id", controller.getRecipientById);
  router.post(
    "/recipients",
    validate(createEmailRecipientSchema),
    controller.createRecipient,
  );
  router.put(
    "/recipients/:id",
    validate(updateEmailRecipientSchema),
    controller.updateRecipient,
  );
  router.patch("/recipients/:id/toggle", controller.toggleRecipient);
  router.delete("/recipients/:id", controller.deleteRecipient);

  // ============================================
  // Notification Preference Routes
  // ============================================
  router.get("/notifications", controller.getNotificationPreferences);
  router.put(
    "/notifications",
    validate(updateNotificationPreferenceSchema),
    controller.updateNotificationPreferences,
  );

  return router;
};

export default createEmailRoutes;
