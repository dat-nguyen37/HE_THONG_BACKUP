import { Request, Response, NextFunction } from 'express';

/**
 * Rate limiter đơn giản trong bộ nhớ (fixed window).
 * Đủ cho 1 instance backend; nếu chạy nhiều instance cần chuyển sang Redis.
 */
interface RateLimitOptions {
  windowMs: number;
  max: number;
  /** Khoá đếm, mặc định theo IP */
  key?: (req: Request) => string | null;
  message?: string;
}

const RATE_LIMIT_MESSAGE = 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau ít phút.';

export function rateLimit(options: RateLimitOptions) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  // Dọn bộ đếm hết hạn để Map không phình mãi
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, options.windowMs);
  cleanup.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = options.key ? options.key(req) : req.ip || 'unknown';
    if (!key) {
      next();
      return;
    }

    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + options.windowMs };
      hits.set(key, entry);
    }
    entry.count++;

    if (entry.count > options.max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000).toString());
      res.status(429).json({
        success: false,
        error: { code: 'RATE_LIMITED', message: options.message || RATE_LIMIT_MESSAGE },
      });
      return;
    }
    next();
  };
}

const MINUTE = 60 * 1000;

/** Đăng nhập: 10 lần / 15 phút / IP */
export const loginRateLimit = rateLimit({ windowMs: 15 * MINUTE, max: 10 });

/** Nhập mã 2FA: 20 lần / 15 phút / IP và 5 lần / temp token */
export const twoFactorIpRateLimit = rateLimit({ windowMs: 15 * MINUTE, max: 20 });
export const twoFactorTokenRateLimit = rateLimit({
  windowMs: 5 * MINUTE,
  max: 5,
  key: (req) => (typeof req.body?.tempToken === 'string' ? `2fa:${req.body.tempToken}` : null),
  message: 'Nhập sai mã quá nhiều lần. Vui lòng đăng nhập lại.',
});

/** Quên / đặt lại mật khẩu: 5 lần / 15 phút / IP */
export const passwordResetRateLimit = rateLimit({ windowMs: 15 * MINUTE, max: 5 });
