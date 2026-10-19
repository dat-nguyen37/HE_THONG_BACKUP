import { Request, Response, NextFunction } from 'express';
import { TokenPayload } from '../modules/auth/services/token.service';

/**
 * Role Middleware
 * Kiểm tra quyền truy cập dựa trên role
 */
export class RoleMiddleware {
  /**
   * Require specific role(s)
   * @param allowedRoles - List of allowed roles
   */
  requireRole(...allowedRoles: string[]) {
    return (req: Request, res: Response, next: NextFunction): void => {
      // Check if user is authenticated (auth middleware must run first)
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
        return;
      }

      // Check if user role is allowed
      if (!allowedRoles.includes(req.user.role)) {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Bạn không có quyền thực hiện thao tác này (cần quyền admin)',
          },
        });
        return;
      }

      next();
    };
  }

  /**
   * Require admin role
   */
  requireAdmin = this.requireRole('admin');

  /**
   * Require admin or viewer role (any authenticated user)
   */
  requireAnyRole = this.requireRole('admin', 'viewer');

  /**
   * Viewer chỉ được đọc: GET/HEAD/OPTIONS cho mọi role,
   * các method ghi/xoá (POST/PUT/PATCH/DELETE) yêu cầu admin.
   * Gắn ở cấp router, sau authMiddleware.requireAuth.
   */
  requireWriteAccess = (req: Request, res: Response, next: NextFunction): void => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      next();
      return;
    }
    this.requireAdmin(req, res, next);
  };

  /**
   * Check if user has permission
   * @param user - User payload
   * @param permission - Required permission
   */
  static hasPermission(user: TokenPayload, permission: string): boolean {
    // Admin has all permissions
    if (user.role === 'admin') {
      return true;
    }

    // Viewer permissions
    const viewerPermissions = [
      'dashboard:view',
      'backup:view',
      'restore:view',
      'files:view',
    ];

    return viewerPermissions.includes(permission);
  }

  /**
   * Check if user can perform write operation
   */
  static canWrite(user: TokenPayload): boolean {
    return user.role === 'admin';
  }

  /**
   * Check if user can delete
   */
  static canDelete(user: TokenPayload): boolean {
    return user.role === 'admin';
  }

  /**
   * Check if user can manage users
   */
  static canManageUsers(user: TokenPayload): boolean {
    return user.role === 'admin';
  }
}

export const roleMiddleware = new RoleMiddleware();
export default roleMiddleware;
