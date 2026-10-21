import { Request, Response, NextFunction } from 'express';
import type { Schema } from 'joi';

/**
 * Kiểm tra req.body bằng Joi (abortEarly: false, stripUnknown: true) rồi gán `req.body = value`
 * (bỏ trường thừa, áp mặc định/ép kiểu) — service chỉ nhận trường đã khai báo trong schema.
 * Lỗi → 400 VALIDATION_ERROR, message = lỗi đầu tiên (form hiển thị được), details = mọi lỗi.
 */
export function validateBody(schema: Schema) {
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
    req.body = value;
    next();
  };
}
