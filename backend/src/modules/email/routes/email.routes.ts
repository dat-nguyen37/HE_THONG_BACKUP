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

/**
 * Email Routes
 * API endpoints cho email notification settings
 */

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
    validateBody(updateEmailConfigSchema),
    controller.updateEmailConfig,
  );
  router.delete("/email", controller.deleteEmailConfig);
  router.post(
    "/email/test",
    validateBody(testEmailSchema),
    controller.testEmail,
  );

  // ============================================
  // Email Recipient Routes
  // ============================================
  router.get("/recipients", controller.getRecipients);
  router.get("/recipients/:id", controller.getRecipientById);
  router.post(
    "/recipients",
    validateBody(createEmailRecipientSchema),
    controller.createRecipient,
  );
  router.put(
    "/recipients/:id",
    validateBody(updateEmailRecipientSchema),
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
    validateBody(updateNotificationPreferenceSchema),
    controller.updateNotificationPreferences,
  );

  return router;
};

export default createEmailRoutes;
