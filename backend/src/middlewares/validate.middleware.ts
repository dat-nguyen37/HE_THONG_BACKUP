import { Request, Response, NextFunction } from 'express';
import type { Schema } from 'joi';

export interface ValidateOptions {
  /**
   * true (mặc định): gán `req.body = value` — bỏ trường thừa (stripUnknown), áp giá trị mặc định/ép kiểu của Joi.
   * false: chỉ kiểm tra, giữ nguyên body gốc (một số route cũ có schema chưa khai báo đủ trường controller đọc).
   */
  assign?: boolean;
}

/**
 * Kiểm tra req.body bằng Joi (abortEarly: false, stripUnknown: true).
 * Lỗi → 400 VALIDATION_ERROR, message = lỗi đầu tiên (form hiển thị được), details = mọi lỗi.
 */
export function validateBody(schema: Schema, options: ValidateOptions = {}) {
  const assign = options.assign !== false;
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const details = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }));
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: details[0]?.message || 'Dữ liệu không hợp lệ', details },
      });
      return;
    }
    if (assign) req.body = value;
    next();
  };
}
