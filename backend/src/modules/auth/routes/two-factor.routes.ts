import { Router } from "express";
import { TwoFactorController } from "../controllers/two-factor.controller";
import { authMiddleware } from "../../../middlewares/auth.middleware";
import {
  verifyTwoFactorSchema,
  disableTwoFactorSchema,
} from "../validators/two-factor.validator";
import { validateBody } from '../../../middlewares/validate.middleware';
import type { Schema } from 'joi';

// Giữ nguyên req.body gốc (route cũ chưa gán value) — xem ROADMAP nợ kỹ thuật
const validate = (schema: Schema) => validateBody(schema, { assign: false });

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
