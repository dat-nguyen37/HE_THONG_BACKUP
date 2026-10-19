import { Request, Response, NextFunction } from 'express';
import { TokenService, TokenPayload } from '../modules/auth/services/token.service';
import { User } from '../database/models';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

/**
 * Auth Middleware
 * Verify JWT token và attach user info vào request
 */
export class AuthMiddleware {
  /**
   * Require authentication
   * Verify JWT token từ Authorization header
   */
  requireAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // 1. Get token from header
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Access token is required',
          },
        });
        return;
      }

      const token = authHeader.split(' ')[1];

      if (!token) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Access token is required',
          },
        });
        return;
      }

      // 2. Verify token
      const payload = TokenService.verifyAccessToken(token);

      // 3. Check if user exists and is active
      const user = await User.findByPk(payload.userId);

      if (!user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User không tồn tại',
          },
        });
        return;
      }

      if (user.status === 'locked') {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Tài khoản đã bị khóa',
          },
        });
        return;
      }

      if (user.status === 'inactive') {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Tài khoản đã bị vô hiệu hóa',
          },
        });
        return;
      }

      // Mật khẩu đã đổi / đặt lại sau khi cấp token → token cũ không còn hiệu lực
      if (payload.tokenVersion !== undefined && payload.tokenVersion !== user.token_version) {
        res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_TOKEN',
            message: 'Phiên đăng nhập đã bị thu hồi, vui lòng đăng nhập lại',
          },
        });
        return;
      }

      // 4. Attach user to request
      req.user = payload;

      next();
    } catch (error: any) {
      if (error.message === 'ACCESS_TOKEN_EXPIRED') {
        res.status(401).json({
          success: false,
          error: {
            code: 'TOKEN_EXPIRED',
            message: 'Access token has expired',
          },
        });
        return;
      }

      if (error.message === 'INVALID_ACCESS_TOKEN') {
        res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_TOKEN',
            message: 'Invalid access token',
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
  };

  /**
   * Optional authentication
   * Attach user if token is valid, but don't fail if missing
   */
  optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;

      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];

        if (token) {
          try {
            const payload = TokenService.verifyAccessToken(token);
            const user = await User.findByPk(payload.userId);

            if (user && user.status === 'active') {
              req.user = payload;
            }
          } catch {
            // Ignore invalid token for optional auth
          }
        }
      }

      next();
    } catch {
      next();
    }
  };
}

// Export singleton instance
export const authMiddleware = new AuthMiddleware();
export default authMiddleware;
