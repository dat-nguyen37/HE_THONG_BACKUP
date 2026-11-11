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
        const message =
          allowedRoles.length === 1 && allowedRoles[0] === 'admin'
            ? 'Bạn không có quyền thực hiện thao tác này (cần quyền admin)'
            : 'Bạn không có quyền thực hiện thao tác này (tài khoản chỉ có quyền xem)';
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message,
          },
        });
        return;
      }

      next();
    };
  }

  /**
   * Require admin role (quản trị toàn hệ thống: công ty, người dùng, cấu hình hệ thống)
   */
  requireAdmin = this.requireRole('admin');

  /**
   * Require write access role (admin toàn hệ thống hoặc user thao tác trong công ty)
   */
  requireWriteRole = this.requireRole('admin', 'user');

  /**
   * Require any authenticated role
   */
  requireAnyRole = this.requireRole('admin', 'user', 'viewer');

  /**
   * Viewer chỉ được đọc: GET/HEAD/OPTIONS cho mọi role,
   * các method ghi/xoá (POST/PUT/PATCH/DELETE) yêu cầu admin hoặc user công ty.
   * Gắn ở cấp router, sau authMiddleware.requireAuth.
   */
  requireWriteAccess = (req: Request, res: Response, next: NextFunction): void => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      next();
      return;
    }
    this.requireWriteRole(req, res, next);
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

    if (user.role === 'user') {
      return !['companies:manage', 'users:manage'].includes(permission);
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
    return user.role === 'admin' || user.role === 'user';
  }

  /**
   * Check if user can delete
   */
  static canDelete(user: TokenPayload): boolean {
    return user.role === 'admin' || user.role === 'user';
  }

  /**
   * Check if user can manage system companies / users
   */
  static canManageUsers(user: TokenPayload): boolean {
    return user.role === 'admin';
  }

  /**
   * Check if user is system-wide admin
   */
  static isAdmin(user: TokenPayload): boolean {
    return user.role === 'admin';
  }
}

export const roleMiddleware = new RoleMiddleware();
export default roleMiddleware;
