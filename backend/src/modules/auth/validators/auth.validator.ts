import Joi from 'joi';

/**
 * Auth Validators
 * Validate input cho authentication endpoints (dùng với validateBody)
 */

// Mật khẩu mới: ≥ 8 ký tự, có chữ hoa, chữ thường và chữ số
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;

export const loginSchema = Joi.object({
  username: Joi.string().trim().min(3).max(100).required().messages({
    'string.empty': 'Username is required',
    'any.required': 'Username is required',
    'string.min': 'Username must be between 3 and 100 characters',
    'string.max': 'Username must be between 3 and 100 characters',
  }),
  password: Joi.string().min(8).required().messages({
    'string.empty': 'Password is required',
    'any.required': 'Password is required',
    'string.min': 'Password must be at least 8 characters',
  }),
  rememberMe: Joi.boolean().optional().messages({
    'boolean.base': 'Remember me must be a boolean',
  }),
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required().messages({
    'string.empty': 'Email is required',
    'any.required': 'Email is required',
    'string.email': 'Invalid email format',
  }),
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().trim().required().messages({
    'string.empty': 'Reset token is required',
    'any.required': 'Reset token is required',
  }),
  password: Joi.string().min(8).pattern(STRONG_PASSWORD).required().messages({
    'string.empty': 'Password is required',
    'any.required': 'Password is required',
    'string.min': 'Password must be at least 8 characters',
    'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, and one number',
  }),
  confirmPassword: Joi.any().valid(Joi.ref('password')).required().messages({
    'any.required': 'Confirm password is required',
    'any.only': 'Passwords do not match',
  }),
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'string.empty': 'Vui lòng nhập mật khẩu hiện tại',
    'any.required': 'Vui lòng nhập mật khẩu hiện tại',
  }),
  newPassword: Joi.string().min(8).pattern(STRONG_PASSWORD).invalid(Joi.ref('currentPassword')).required().messages({
    'string.empty': 'Vui lòng nhập mật khẩu mới',
    'any.required': 'Vui lòng nhập mật khẩu mới',
    'string.min': 'Mật khẩu mới phải có ít nhất 8 ký tự',
    'string.pattern.base': 'Mật khẩu mới cần có chữ hoa, chữ thường và chữ số',
    'any.invalid': 'Mật khẩu mới phải khác mật khẩu hiện tại',
  }),
  confirmPassword: Joi.any().valid(Joi.ref('newPassword')).required().messages({
    'any.required': 'Confirm password is required',
    'any.only': 'Passwords do not match',
  }),
});

export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().trim().required().messages({
    'string.empty': 'Refresh token is required',
    'any.required': 'Refresh token is required',
  }),
});
