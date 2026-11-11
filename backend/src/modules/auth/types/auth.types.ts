/**
 * Auth Types
 * TypeScript interfaces cho authentication module
 */

// User Types
export type UserRole = "admin" | "user" | "viewer";

export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  fullName: string | null;
  role: UserRole;
  companyId: string | null;
  status: "active" | "locked" | "inactive";

  // Password reset
  resetToken: string | null;
  resetTokenExpires: Date | null;

  // Login attempts
  loginAttempts: number;
  lockedUntil: Date | null;

  // Token version for revocation
  tokenVersion: number;

  // Metadata
  lastLoginAt: Date | null;
  lastLoginIp: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserDTO {
  username: string;
  email: string;
  password: string;
  fullName?: string;
  role?: UserRole;
  companyId?: string | null;
}

export interface UpdateUserDTO {
  email?: string;
  fullName?: string;
  role?: UserRole;
  companyId?: string | null;
  status?: "active" | "locked" | "inactive";
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  fullName: string | null;
  role: UserRole;
  companyId: string | null;
  companyCode: string | null;
  companyName: string | null;
  status: "active" | "locked" | "inactive";
  lastLoginAt: Date | null;
  createdAt: Date;
}

// Token Types
export interface RefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  isRevoked: boolean;
  createdAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface TokenPayload {
  userId: string;
  username: string;
  role: UserRole;
  companyId: string | null;
  companyCode?: string | null;
  companyName?: string | null;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenVersion: number;
  jti: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

// Login Types
export interface LoginDTO {
  username: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  user: UserResponse;
  tokens: TokenPair;
}

// Login History
export interface LoginHistory {
  id: string;
  userId: string | null;
  username: string;
  ipAddress: string;
  userAgent: string | null;
  status: "success" | "failed_password" | "failed_locked" | "failed_inactive";
  failureReason: string | null;
  createdAt: Date;
}

// Request with Auth
export interface AuthenticatedRequest extends Express.Request {
  user?: TokenPayload;
}

// API Response
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

// Error Types
export class AppError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = "AppError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = "Unauthorized") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class TwoFactorError extends AppError {
  constructor(message: string = "Two-factor verification failed") {
    super(message, 400, "2FA_ERROR");
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = "Forbidden") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = "Not found") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message: string = "Conflict") {
    super(message, 409, "CONFLICT");
  }
}

export class ValidationError extends AppError {
  details?: any;
  constructor(message: string = "Validation error", details?: any) {
    super(message, 400, "VALIDATION_ERROR");
    this.details = details;
  }
}
