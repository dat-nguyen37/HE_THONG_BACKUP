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
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  changePasswordValidation,
  refreshTokenValidation,
  handleValidationErrors,
} from '../validators/auth.validator';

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
    loginValidation,
    handleValidationErrors,
    authController.login
  );

  // 2FA login (public - no auth required)
  router.post(
    '/login/2fa',
    twoFactorIpRateLimit,
    twoFactorTokenRateLimit,
    authController.verifyTwoFactor
  );

  router.post(
    '/refresh',
    refreshTokenValidation,
    handleValidationErrors,
    authController.refreshToken
  );

  router.post(
    '/forgot-password',
    passwordResetRateLimit,
    forgotPasswordValidation,
    handleValidationErrors,
    authController.forgotPassword
  );

  router.post(
    '/reset-password',
    passwordResetRateLimit,
    resetPasswordValidation,
    handleValidationErrors,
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
    changePasswordValidation,
    handleValidationErrors,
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
