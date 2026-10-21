import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';
import {
  loginRateLimit,
  twoFactorIpRateLimit,
  twoFactorTokenRateLimit,
  passwordResetRateLimit,
} from '../../../middlewares/rate-limit.middleware';
import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  refreshTokenSchema,
} from '../validators/auth.validator';
import { loginTwoFactorSchema } from '../validators/two-factor.validator';
import { validateBody } from '../../../middlewares/validate.middleware';

/**
 * Auth Routes
 * Router cho authentication endpoints
 */
export const createAuthRoutes = (): Router => {
  const router = Router();
  const authController = new AuthController();

  // Public routes
  router.post(
    '/login',
    loginRateLimit,
    validateBody(loginSchema),
    authController.login
  );

  // 2FA login (public - no auth required)
  router.post(
    '/login/2fa',
    twoFactorIpRateLimit,
    twoFactorTokenRateLimit,
    validateBody(loginTwoFactorSchema),
    authController.verifyTwoFactor
  );

  router.post(
    '/refresh',
    validateBody(refreshTokenSchema),
    authController.refreshToken
  );

  router.post(
    '/forgot-password',
    passwordResetRateLimit,
    validateBody(forgotPasswordSchema),
    authController.forgotPassword
  );

  router.post(
    '/reset-password',
    passwordResetRateLimit,
    validateBody(resetPasswordSchema),
    authController.resetPassword
  );

  // Protected routes (require authentication)
  router.post(
    '/logout',
    authMiddleware.requireAuth,
    authController.logout
  );

  router.put(
    '/change-password',
    authMiddleware.requireAuth,
    validateBody(changePasswordSchema),
    authController.changePassword
  );

  router.get(
    '/me',
    authMiddleware.requireAuth,
    authController.getCurrentUser
  );

  return router;
};

export default createAuthRoutes;
