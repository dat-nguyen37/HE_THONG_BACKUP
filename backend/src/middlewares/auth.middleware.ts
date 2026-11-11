import { Request, Response, NextFunction } from 'express';
import { TokenService, TokenPayload } from '../modules/auth/services/token.service';
import { UserRole } from '../modules/auth/types/auth.types';
import { Company, User } from '../database/models';
import type { CompanyScope } from './company-scope.middleware';

// Extend Express Request to include user and companyScope
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
      companyScope?: CompanyScope;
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
      // 1. Get token from header or query param (dành cho EventSource SSE)
      let token: string | undefined;
      const authHeader = req.headers.authorization;

      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
      } else if (req.query && typeof req.query.token === 'string') {
        token = req.query.token;
      }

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
      const user = (await User.findByPk(payload.userId, {
        include: [{ model: Company, as: 'company', attributes: ['id', 'code', 'name', 'isActive'] }],
      })) as (User & { company?: Company | null }) | null;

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

      // Kiểm tra công ty với tài khoản không phải admin hệ thống
      if (user.role !== 'admin') {
        if (!user.company_id) {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'Tài khoản chưa được gán công ty. Vui lòng liên hệ quản trị viên.',
            },
          });
          return;
        }
        if (user.company && !user.company.isActive) {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'Công ty của bạn đang tạm ngừng hoạt động.',
            },
          });
          return;
        }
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

      // 4. Attach live user info (role + company) to request
      req.user = {
        ...payload,
        userId: user.id,
        username: user.username,
        role: user.role as UserRole,
        companyId: user.company_id ?? null,
        companyCode: user.company?.code ?? null,
        companyName: user.company?.name ?? null,
      };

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
