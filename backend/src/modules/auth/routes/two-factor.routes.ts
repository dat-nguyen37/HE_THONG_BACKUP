import { Router } from "express";
import { TwoFactorController } from "../controllers/two-factor.controller";
import { authMiddleware } from "../../../middlewares/auth.middleware";
import {
  verifyTwoFactorSchema,
  disableTwoFactorSchema,
} from "../validators/two-factor.validator";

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

export const createTwoFactorRoutes = (): Router => {
  const router = Router();
  const controller = new TwoFactorController();

  // All routes require authentication
  router.use(authMiddleware.requireAuth);

  // Setup 2FA
  router.post("/setup", controller.setup);

  // Verify and enable 2FA
  router.post("/verify", validate(verifyTwoFactorSchema), controller.verify);

  // Disable 2FA
  router.delete(
    "/disable",
    validate(disableTwoFactorSchema),
    controller.disable
  );

  // Get 2FA status
  router.get("/status", controller.status);

  // Regenerate backup codes
  router.post("/backup-codes/regenerate", controller.regenerateBackupCodes);

  return router;
};

export default createTwoFactorRoutes;
