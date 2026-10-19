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

/**
 * Email Routes
 * API endpoints cho email notification settings
 */

const validate = (schema: any) => (req: any, res: any, next: any) => {
  const { error } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    const errors = error.details.map((d: any) => ({
      field: d.path.join("."),
      message: d.message,
    }));
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Validation failed", details: errors },
    });
  }
  next();
};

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
