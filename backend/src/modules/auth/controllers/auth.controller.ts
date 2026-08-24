import { Request, Response } from 'express';
import authService from '../services/auth.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

/**
 * Auth Controller
 * Xử lý HTTP requests cho authentication
 */
export class AuthController {
  /**
   * POST /api/auth/login
   */
  login = async (req: Request, res: Response): Promise<void> => {
    try {
      const { username, password, rememberMe } = req.body;

      // Get client info
      const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
      const userAgent = req.headers['user-agent'] || null;

      // Call service
      const result = await authService.login(
        { username, password, rememberMe },
        ipAddress,
        userAgent
      );

      const response: ApiResponse = {
        success: true,
        data: result,
      };

      res.status(200).json(response);
    } catch (error: any) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/auth/login/2fa
   * Verify 2FA code and complete login
   */
  verifyTwoFactor = async (req: Request, res: Response): Promise<void> => {
    try {
      const { tempToken, code } = req.body;

      // Get client info
      const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
      const userAgent = req.headers['user-agent'] || null;

      // Call service
      const result = await authService.verifyTwoFactor(
        tempToken,
        code,
        ipAddress,
        userAgent
      );

      const response: ApiResponse = {
        success: true,
        data: result,
      };

      res.status(200).json(response);
    } catch (error: any) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/auth/logout
   */
  logout = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
        return;
      }

      await authService.logout(userId);

      const response: ApiResponse = {
        success: true,
        data: { message: 'Logged out successfully' },
      };

      res.status(200).json(response);
    } catch (error: any) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/auth/refresh
   */
  refreshToken = async (req: Request, res: Response): Promise<void> => {
    try {
      const { refreshToken } = req.body;

      const tokens = await authService.refreshToken(refreshToken);

      const response: ApiResponse = {
        success: true,
        data: tokens,
      };

      res.status(200).json(response);
    } catch (error: any) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/auth/forgot-password
   */
  forgotPassword = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email } = req.body;

      await authService.requestPasswordReset(email);

      // Always return success (don't reveal if email exists)
      const response: ApiResponse = {
        success: true,
        data: {
          message: 'If an account with that email exists, a password reset link has been sent.',
        },
      };

      res.status(200).json(response);
    } catch (error: any) {
      this.handleError(res, error);
    }
  };

  /**
   * POST /api/auth/reset-password
   */
  resetPassword = async (req: Request, res: Response): Promise<void> => {
    try {
      const { token, password } = req.body;

      await authService.resetPassword(token, password);

      const response: ApiResponse = {
        success: true,
        data: {
          message: 'Password has been reset successfully',
        },
      };

      res.status(200).json(response);
    } catch (error: any) {
      this.handleError(res, error);
    }
  };

  /**
   * PUT /api/auth/change-password
   */
  changePassword = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
        return;
      }

      const { currentPassword, newPassword } = req.body;

      await authService.changePassword(userId, currentPassword, newPassword);

      const response: ApiResponse = {
        success: true,
        data: {
          message: 'Password changed successfully. Please login again.',
        },
      };

      res.status(200).json(response);
    } catch (error: any) {
      this.handleError(res, error);
    }
  };

  /**
   * GET /api/auth/me
   */
  getCurrentUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
        return;
      }

      const user = await authService.getCurrentUser(userId);

      const response: ApiResponse = {
        success: true,
        data: user,
      };

      res.status(200).json(response);
    } catch (error: any) {
      this.handleError(res, error);
    }
  };

  /**
   * Handle errors
   */
  private handleError(res: Response, error: any): void {
    console.error('Auth error:', error);

    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      },
    });
  }
}

export default new AuthController();
