import { Request, Response, NextFunction } from 'express';
import { TokenPayload } from '../modules/auth/services/token.service';
import { ForbiddenError, UnauthorizedError, ValidationError } from '../modules/auth/types/auth.types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface CompanyScope {
  isAdmin: boolean;
  userId: string;
  /** null = admin đang xem toàn bộ công ty; có giá trị = lọc/ép theo 1 công ty cụ thể */
  companyId: string | null;
}

function normalizeOptionalUuid(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === 'all') return null;
  if (!UUID_REGEX.test(trimmed)) {
    throw new ValidationError('companyId không hợp lệ');
  }
  return trimmed;
}

/**
 * Xác định phạm vi công ty từ user đang đăng nhập và tham số lọc (nếu có).
 * - Admin: xem tất cả (companyId = null) hoặc lọc theo requestedCompanyId.
 * - User công ty: luôn ép companyId = user.companyId, bỏ qua requestedCompanyId từ client.
 */
export function resolveCompanyScope(
  user: TokenPayload | undefined,
  requestedCompanyId?: unknown,
): CompanyScope {
  if (!user) {
    throw new UnauthorizedError('Authentication required');
  }

  if (user.role === 'admin') {
    return {
      isAdmin: true,
      userId: user.userId,
      companyId: normalizeOptionalUuid(requestedCompanyId),
    };
  }

  if (!user.companyId) {
    throw new ForbiddenError('Tài khoản chưa được gán công ty. Vui lòng liên hệ quản trị viên.');
  }

  return {
    isAdmin: false,
    userId: user.userId,
    companyId: user.companyId,
  };
}

/**
 * Middleware gắn `req.companyScope` vào request (chạy sau `authMiddleware.requireAuth`).
 */
export function attachCompanyScope(req: Request, res: Response, next: NextFunction): void {
  try {
    const requestedCompanyId = req.query?.companyId ?? req.body?.companyId;
    req.companyScope = resolveCompanyScope(req.user, requestedCompanyId);
    next();
  } catch (error: any) {
    const statusCode = error?.statusCode || 403;
    res.status(statusCode).json({
      success: false,
      error: {
        code: error?.code || 'FORBIDDEN',
        message: error?.message || 'Không có quyền truy cập phạm vi công ty',
      },
    });
  }
}

/**
 * Trả về điều kiện `where` Sequelize theo `companyId` (hoặc `company_id` cho model snake_case).
 */
export function companyWhereClause(
  scope: CompanyScope,
  fieldName: 'companyId' | 'company_id' = 'companyId',
): Record<string, string> {
  if (!scope.companyId) return {};
  return { [fieldName]: scope.companyId };
}

/**
 * Chặn truy cập/thao tác chéo công ty (IDOR) khi thao tác trên bản ghi cụ thể.
 */
export function assertRecordCompanyAccess(
  scope: CompanyScope,
  recordCompanyId: string | null | undefined,
  resourceLabel = 'dữ liệu',
): void {
  if (scope.isAdmin) return;
  if (!recordCompanyId || recordCompanyId !== scope.companyId) {
    throw new ForbiddenError(`Bạn không có quyền truy cập ${resourceLabel} của công ty khác`);
  }
}

/**
 * Xác định `companyId` đích khi tạo hoặc cập nhật tài nguyên.
 * - User công ty: luôn trả về `scope.companyId`; nếu cố gửi companyId của công ty khác → 403.
 * - Admin: lấy `requestedCompanyId` (nếu có), hoặc fallback về `fallbackCompanyId` (vd. công ty hiện tại khi sửa).
 */
export function resolveTargetCompanyId(
  scope: CompanyScope,
  requestedCompanyId?: unknown,
  fallbackCompanyId?: string | null,
): string {
  const normalizedRequested = normalizeOptionalUuid(requestedCompanyId);

  if (!scope.isAdmin) {
    if (normalizedRequested && normalizedRequested !== scope.companyId) {
      throw new ForbiddenError('Bạn không thể gán tài nguyên cho công ty khác');
    }
    if (!scope.companyId) {
      throw new ForbiddenError('Tài khoản chưa được gán công ty');
    }
    return scope.companyId;
  }

  const target = normalizedRequested ?? fallbackCompanyId ?? null;
  if (!target) {
    throw new ValidationError('Vui lòng chọn công ty');
  }
  return target;
}

