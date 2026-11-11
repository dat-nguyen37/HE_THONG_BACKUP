import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { UserRole } from "../types/auth.types";

// Types
export interface TokenPayload {
  userId: string;
  username: string;
  role: UserRole;
  companyId: string | null;
  companyCode?: string | null;
  companyName?: string | null;
  /** token_version của user lúc cấp — đổi/đặt lại mật khẩu tăng version → access token cũ bị từ chối */
  tokenVersion?: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenVersion: number;
  jti: string; // Unique token ID for revocation
  /** Phiên "ghi nhớ đăng nhập" — giữ nguyên thời hạn 30 ngày khi xoay vòng refresh token */
  rememberMe?: boolean;
}

// Configuration
// Fallback chỉ dùng cho môi trường dev; production bắt buộc đặt env (xem config/security-check.ts)
export const DEFAULT_JWT_SECRET = "default-secret-change-in-production";
export const DEFAULT_JWT_REFRESH_SECRET = "default-refresh-secret";
const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_JWT_SECRET;
const JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || DEFAULT_JWT_REFRESH_SECRET;
const ACCESS_TOKEN_EXPIRES_IN = "15m";
const TEMP_TOKEN_EXPIRES_IN = "5m"; // 5 minutes for 2FA verification
const REFRESH_TOKEN_EXPIRES_IN = "7d";
const REFRESH_TOKEN_REMEMBER_ME_EXPIRES_IN = "30d";

/**
 * Token Service
 * Xử lý tạo, verify, và manage JWT tokens
 */
export class TokenService {
  /**
   * Generate Access Token
   * @param payload - User info to include in token
   * @returns string - JWT Access Token
   */
  static generateAccessToken(payload: TokenPayload): string {
    const options: SignOptions = {
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      issuer: "webbackupmanager",
      algorithm: "HS256",
    };

    return jwt.sign(payload, JWT_SECRET, options);
  }

  /**
   * Generate Temp Token for 2FA verification
   * @param payload - User info to include in token
   * @returns string - JWT Temp Token (expires in 5 minutes)
   */
  static generateTempToken(payload: TokenPayload, rememberMe: boolean = false): string {
    const options: SignOptions = {
      expiresIn: TEMP_TOKEN_EXPIRES_IN,
      issuer: "webbackupmanager",
      algorithm: "HS256",
    };

    // rememberMe đi kèm temp token để bước nhập mã 2FA cấp refresh token đúng thời hạn
    return jwt.sign({ ...payload, purpose: "2fa", rememberMe }, JWT_SECRET, options);
  }

  /**
   * Generate Refresh Token
   * @param userId - User ID
   * @param tokenVersion - Token version for revocation
   * @param rememberMe - Extended expiry (30 days vs 7 days)
   * @returns { token: string; expiresAt: Date }
   */
  static generateRefreshToken(
    userId: string,
    tokenVersion: number,
    rememberMe: boolean = false,
  ): { token: string; expiresAt: Date; jti: string } {
    const jti = uuidv4();
    const expiresIn = rememberMe
      ? REFRESH_TOKEN_REMEMBER_ME_EXPIRES_IN
      : REFRESH_TOKEN_EXPIRES_IN;

    const payload: RefreshTokenPayload = {
      userId,
      tokenVersion,
      jti,
      rememberMe,
    };

    const options: SignOptions = {
      expiresIn: expiresIn as any,
      issuer: "webbackupmanager",
      algorithm: "HS256",
    };

    const token = jwt.sign(payload, JWT_REFRESH_SECRET, options);

    // Calculate expiry date
    const expiresAt = new Date();
    if (rememberMe) {
      expiresAt.setDate(expiresAt.getDate() + 30);
    } else {
      expiresAt.setDate(expiresAt.getDate() + 7);
    }

    return { token, expiresAt, jti };
  }

  /**
   * Generate Token Pair (Access + Refresh)
   * @param payload - User info
   * @param tokenVersion - Token version
   * @param rememberMe - Extended refresh token expiry
   * @returns TokenPair
   */
  static generateTokenPair(
    payload: TokenPayload,
    tokenVersion: number,
    rememberMe: boolean = false,
  ): TokenPair & { refreshTokenExpiresAt: Date; refreshTokenJti: string } {
    const accessToken = this.generateAccessToken({ ...payload, tokenVersion });
    const {
      token: refreshToken,
      expiresAt: refreshTokenExpiresAt,
      jti,
    } = this.generateRefreshToken(payload.userId, tokenVersion, rememberMe);

    return {
      accessToken,
      refreshToken,
      refreshTokenExpiresAt,
      refreshTokenJti: jti,
    };
  }

  /**
   * Verify Access Token
   * @param token - JWT Access Token
   * @returns TokenPayload - Decoded token payload
   */
  static verifyAccessToken(token: string): TokenPayload {
    const decoded = TokenService.decodeSignedToken(token);

    // Token có purpose (vd. temp token 2FA) KHÔNG phải access token
    if (decoded.purpose) {
      throw new Error("INVALID_ACCESS_TOKEN");
    }

    return {
      userId: decoded.userId,
      username: decoded.username,
      role: decoded.role,
      companyId: decoded.companyId ?? null,
      companyCode: decoded.companyCode ?? null,
      companyName: decoded.companyName ?? null,
      tokenVersion: decoded.tokenVersion,
    };
  }

  /**
   * Verify Temp Token (2FA login)
   * Chỉ chấp nhận token được tạo bởi generateTempToken (purpose = "2fa")
   */
  static verifyTempToken(token: string): TokenPayload & { rememberMe: boolean } {
    const decoded = TokenService.decodeSignedToken(token);

    if (decoded.purpose !== "2fa") {
      throw new Error("INVALID_ACCESS_TOKEN");
    }

    return {
      userId: decoded.userId,
      username: decoded.username,
      role: decoded.role,
      companyId: decoded.companyId ?? null,
      companyCode: decoded.companyCode ?? null,
      companyName: decoded.companyName ?? null,
      rememberMe: decoded.rememberMe === true,
    };
  }

  private static decodeSignedToken(
    token: string,
  ): JwtPayload & TokenPayload & { purpose?: string; rememberMe?: boolean } {
    try {
      return jwt.verify(token, JWT_SECRET, {
        issuer: "webbackupmanager",
        algorithms: ["HS256"],
      }) as JwtPayload & TokenPayload & { purpose?: string; rememberMe?: boolean };
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error("ACCESS_TOKEN_EXPIRED");
      }
      throw new Error("INVALID_ACCESS_TOKEN");
    }
  }

  /**
   * Verify Refresh Token
   * @param token - JWT Refresh Token
   * @returns RefreshTokenPayload - Decoded refresh token payload
   */
  static verifyRefreshToken(token: string): RefreshTokenPayload {
    try {
      const decoded = jwt.verify(token, JWT_REFRESH_SECRET, {
        issuer: "webbackupmanager",
        algorithms: ["HS256"],
      }) as JwtPayload & RefreshTokenPayload;

      return {
        userId: decoded.userId,
        tokenVersion: decoded.tokenVersion,
        jti: decoded.jti,
        rememberMe: decoded.rememberMe === true,
      };
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error("REFRESH_TOKEN_EXPIRED");
      }
      throw new Error("INVALID_REFRESH_TOKEN");
    }
  }

  /**
   * Decode token without verification (for debugging)
   * @param token - JWT token
   * @returns JwtPayload | null
   */
  static decode(token: string): JwtPayload | null {
    try {
      return jwt.decode(token) as JwtPayload;
    } catch {
      return null;
    }
  }
}

export default TokenService;
