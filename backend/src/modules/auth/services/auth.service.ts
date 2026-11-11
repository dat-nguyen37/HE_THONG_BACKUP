import { TokenService, TokenPayload } from './token.service';
import { PasswordService } from './password.service';
import authRepository from '../repositories/auth.repository';
import twoFactorService from './two-factor.service';
import {
  LoginDTO,
  LoginResponse,
  UserResponse,
  UserRole,
  TokenPair,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  TwoFactorError,
  ValidationError,
} from '../../auth/types/auth.types';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import emailService from '../../email/services/email.service';
import emailConfigService from '../../email/services/email-config.service';

const RESET_TOKEN_TTL_MINUTES = 60;

// Constants
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;
const INVALID_CREDENTIALS_MESSAGE = 'Tên đăng nhập hoặc mật khẩu không đúng';

function getCompanyMeta(user: any): {
  companyId: string | null;
  companyCode: string | null;
  companyName: string | null;
  companyActive: boolean;
} {
  const company = user.company;
  return {
    companyId: user.company_id ?? null,
    companyCode: company?.code ?? null,
    companyName: company?.name ?? null,
    companyActive: company ? Boolean(company.isActive) : true,
  };
}

function assertUserCompanyAccess(user: any): void {
  if (user.role === 'admin') return;
  const { companyId, companyActive } = getCompanyMeta(user);
  if (!companyId) {
    throw new ForbiddenError('Tài khoản chưa được gán công ty. Vui lòng liên hệ quản trị viên.');
  }
  if (!companyActive) {
    throw new ForbiddenError('Công ty của bạn đang tạm ngừng hoạt động. Vui lòng liên hệ quản trị viên.');
  }
}

function buildTokenPayload(user: any): TokenPayload {
  const { companyId, companyCode, companyName } = getCompanyMeta(user);
  return {
    userId: user.id,
    username: user.username,
    role: user.role as UserRole,
    companyId,
    companyCode,
    companyName,
  };
}

function toUserResponse(user: any): UserResponse {
  const { companyId, companyCode, companyName } = getCompanyMeta(user);
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.full_name,
    role: user.role as UserRole,
    companyId,
    companyCode,
    companyName,
    status: user.status as 'active' | 'locked' | 'inactive',
    lastLoginAt: user.last_login_at,
    createdAt: user.created_at,
  };
}

/**
 * Auth Service
 * Main business logic cho authentication
 */
export class AuthService {
  /**
   * Login
   */
  async login(
    data: LoginDTO,
    ipAddress: string,
    userAgent: string | null
  ): Promise<LoginResponse> {
    // 1. Find user by username
    const user = await authRepository.findUserByUsername(data.username);

    if (!user) {
      await authRepository.createLoginHistory({
        username: data.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'failed_password',
        failure_reason: 'User not found',
      });
      // Cùng thông báo với sai mật khẩu → không dò được username nào tồn tại
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    // 2. Check if account is locked
    if (user.isLocked()) {
      await authRepository.createLoginHistory({
        user_id: user.id,
        username: user.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'failed_locked',
        failure_reason: 'Account locked',
      });
      throw new ForbiddenError(
        'Tài khoản tạm khóa do nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.'
      );
    }

    // 3. Check if account is inactive
    if (user.status === 'inactive') {
      await authRepository.createLoginHistory({
        user_id: user.id,
        username: user.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'failed_inactive',
        failure_reason: 'Account inactive',
      });
      throw new ForbiddenError('Tài khoản đã bị vô hiệu hóa');
    }

    // 3.5 Check company status for non-admin users
    assertUserCompanyAccess(user);

    // 4. Verify password
    const isPasswordValid = await user.comparePassword(data.password);

    if (!isPasswordValid) {
      user.login_attempts += 1;

      if (user.login_attempts >= MAX_LOGIN_ATTEMPTS) {
        user.status = 'locked';
        user.locked_until = new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000);
        await authRepository.saveUser(user);

        await authRepository.createLoginHistory({
          user_id: user.id,
          username: user.username,
          ip_address: ipAddress,
          user_agent: userAgent,
          status: 'failed_locked',
          failure_reason: 'Max attempts reached',
        });

        throw new ForbiddenError(
          'Tài khoản tạm khóa do nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.'
        );
      }

      await authRepository.saveUser(user);

      await authRepository.createLoginHistory({
        user_id: user.id,
        username: user.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'failed_password',
        failure_reason: 'Invalid password',
      });

      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    // 5. Reset login attempts on success
    user.login_attempts = 0;
    user.locked_until = null;
    if (user.status === 'locked') {
      user.status = 'active';
    }

    // 6. Update last login info
    user.last_login_at = new Date();
    user.last_login_ip = ipAddress;
    await authRepository.saveUser(user);

    // 7. Check if 2FA is enabled
    const twoFactorConfig = await authRepository.findEnabledTwoFactorConfig(user.id);

    if (twoFactorConfig) {
      const tempTokenPayload = buildTokenPayload(user);
      const tempToken = TokenService.generateTempToken(tempTokenPayload, data.rememberMe || false);

      await authRepository.createLoginHistory({
        user_id: user.id,
        username: user.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'pending_2fa',
      });

      return {
        user: toUserResponse(user),
        requires2fa: true,
        tempToken,
      } as any;
    }

    // 8. Generate tokens (no 2FA)
    const tokenPayload = buildTokenPayload(user);

    const { accessToken, refreshToken, refreshTokenExpiresAt } =
      TokenService.generateTokenPair(
        tokenPayload,
        user.token_version,
        data.rememberMe || false
      );

    // 9. Store refresh token
    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    await authRepository.createRefreshToken({
      user_id: user.id,
      token_hash: refreshTokenHash,
      expires_at: refreshTokenExpiresAt,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

    // 10. Log successful login
    await authRepository.createLoginHistory({
      user_id: user.id,
      username: user.username,
      ip_address: ipAddress,
      user_agent: userAgent,
      status: 'success',
    });

    return {
      user: toUserResponse(user),
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /**
   * Verify 2FA and complete login
   */
  async verifyTwoFactor(
    tempToken: string,
    code: string,
    ipAddress: string,
    userAgent: string | null
  ): Promise<LoginResponse> {
    let payload;
    try {
      payload = TokenService.verifyTempToken(tempToken);
    } catch (error: any) {
      if (error?.message === 'ACCESS_TOKEN_EXPIRED') {
        throw new TwoFactorError('Phiên xác thực 2FA đã hết hạn, vui lòng đăng nhập lại');
      }
      throw new TwoFactorError('Invalid token purpose');
    }

    const user = await authRepository.findUserById(payload.userId);
    if (!user) {
      throw new UnauthorizedError('User không tồn tại');
    }

    let verified = await twoFactorService.verifyToken(user.id, code);

    if (!verified) {
      verified = await twoFactorService.verifyBackupCode(user.id, code);
    }

    if (user.isLocked()) {
      throw new ForbiddenError(
        'Tài khoản tạm khóa do nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.'
      );
    }

    if (!verified) {
      // Mã 2FA sai cũng tính vào số lần sai → chống dò mã 6 số
      user.login_attempts += 1;
      if (user.login_attempts >= MAX_LOGIN_ATTEMPTS) {
        user.status = 'locked';
        user.locked_until = new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000);
      }
      await authRepository.saveUser(user);

      await authRepository.createLoginHistory({
        user_id: user.id,
        username: user.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'failed_2fa',
        failure_reason: 'Invalid 2FA code',
      });

      if (user.isLocked()) {
        throw new ForbiddenError(
          'Tài khoản tạm khóa do nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.'
        );
      }
      throw new TwoFactorError('Mã xác thực không chính xác');
    }

    // Đăng nhập 2FA thành công → reset bộ đếm
    if (user.login_attempts > 0) {
      user.login_attempts = 0;
      await authRepository.saveUser(user);
    }

    assertUserCompanyAccess(user);

    const tokenPayload = buildTokenPayload(user);

    const { accessToken, refreshToken, refreshTokenExpiresAt } =
      TokenService.generateTokenPair(
        tokenPayload,
        user.token_version,
        payload.rememberMe
      );

    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await authRepository.createRefreshToken({
      user_id: user.id,
      token_hash: refreshTokenHash,
      expires_at: refreshTokenExpiresAt,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

    await authRepository.createLoginHistory({
      user_id: user.id,
      username: user.username,
      ip_address: ipAddress,
      user_agent: userAgent,
      status: 'success',
    });

    return {
      user: toUserResponse(user),
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<TokenPair> {
    // Token hết hạn / sai chữ ký → 401 (trước đây lọt ra 500 INTERNAL_ERROR)
    let payload: ReturnType<typeof TokenService.verifyRefreshToken>;
    try {
      payload = TokenService.verifyRefreshToken(refreshToken);
    } catch (err: any) {
      throw new UnauthorizedError(
        err?.message === 'REFRESH_TOKEN_EXPIRED' ? 'Phiên đăng nhập đã hết hạn' : 'Refresh token không hợp lệ'
      );
    }

    const user = await authRepository.findUserById(payload.userId);

    if (!user) {
      throw new UnauthorizedError('User không tồn tại');
    }

    if (payload.tokenVersion !== user.token_version) {
      throw new UnauthorizedError('Token đã bị thu hồi');
    }

    if (user.status === 'locked') {
      throw new ForbiddenError('Tài khoản đã bị khóa');
    }

    if (user.status === 'inactive') {
      throw new ForbiddenError('Tài khoản đã bị vô hiệu hóa');
    }

    assertUserCompanyAccess(user);

    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const storedToken = await authRepository.findRefreshToken(refreshTokenHash, user.id);

    if (!storedToken || storedToken.isExpired()) {
      throw new UnauthorizedError('Refresh token không hợp lệ hoặc đã hết hạn');
    }

    const tokenPayload = buildTokenPayload(user);

    const {
      accessToken,
      refreshToken: newRefreshToken,
      refreshTokenExpiresAt,
    } = TokenService.generateTokenPair(
      tokenPayload,
      user.token_version,
      payload.rememberMe === true
    );

    storedToken.is_revoked = true;
    await storedToken.save();

    const newRefreshTokenHash = crypto.createHash('sha256').update(newRefreshToken).digest('hex');
    await authRepository.createRefreshToken({
      user_id: user.id,
      token_hash: newRefreshTokenHash,
      expires_at: refreshTokenExpiresAt,
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Logout
   */
  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
      await authRepository.revokeRefreshToken(refreshTokenHash, userId);
    } else {
      await authRepository.revokeAllUserRefreshTokens(userId);
    }
  }

  /**
   * Get current user info
   */
  async getCurrentUser(userId: string): Promise<UserResponse> {
    const user = await authRepository.findUserById(userId);

    if (!user) {
      throw new NotFoundError('User không tồn tại');
    }

    return toUserResponse(user);
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string): Promise<void> {
    const user = await authRepository.findUserByEmail(email);

    if (!user) {
      return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

    // Chỉ lưu hash; token gốc chỉ nằm trong email
    user.reset_token = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.reset_token_expires = expiresAt;
    await authRepository.saveUser(user);

    // Fire-and-forget: thời gian phản hồi không lộ email có tồn tại hay không
    this.sendPasswordResetEmail(user.id, user.email, resetToken).catch((err) =>
      console.error('❌ Gửi email đặt lại mật khẩu thất bại:', err?.message || err)
    );
  }

  private async sendPasswordResetEmail(userId: string, email: string, resetToken: string): Promise<void> {
    const smtpConfig = await emailConfigService.getDecryptedSystemConfig(userId);
    if (!smtpConfig) {
      console.warn('⚠️ Chưa cấu hình SMTP — không gửi được email đặt lại mật khẩu');
      return;
    }

    const appUrl = (process.env.APP_URL || process.env.CORS_ORIGIN?.split(',')[0] || 'http://localhost:3000')
      .trim()
      .replace(/\/+$/, '');
    const link = `${appUrl}/reset-password?token=${resetToken}`;

    await emailService.sendEmail(
      {
        to: email,
        subject: 'Đặt lại mật khẩu InfraHub',
        html: `<p>Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu tài khoản InfraHub.</p>
<p><a href="${link}">Bấm vào đây để đặt mật khẩu mới</a> — link có hiệu lực ${RESET_TOKEN_TTL_MINUTES} phút.</p>
<p>Nếu không phải bạn, hãy bỏ qua email này; mật khẩu sẽ không thay đổi.</p>`,
        text: `Đặt lại mật khẩu InfraHub (hiệu lực ${RESET_TOKEN_TTL_MINUTES} phút): ${link}`,
      },
      smtpConfig,
    );
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const user = await authRepository.findUserByResetToken(token);

    if (!user || !user.isResetTokenValid()) {
      throw new UnauthorizedError('Link đặt lại mật khẩu đã hết hạn hoặc không hợp lệ');
    }

    const validation = PasswordService.validateStrength(newPassword);
    if (!validation.isValid) {
      throw new ValidationError(validation.errors.join('; '), validation.errors);
    }

    user.password_hash = newPassword;
    user.reset_token = null;
    user.reset_token_expires = null;
    user.token_version += 1;
    await authRepository.saveUser(user);
  }

  /**
   * Change password
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await authRepository.findUserById(userId);

    if (!user) {
      throw new NotFoundError('User không tồn tại');
    }

    const isCurrentPasswordValid = await user.comparePassword(currentPassword);

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedError('Mật khẩu hiện tại không chính xác');
    }

    const validation = PasswordService.validateStrength(newPassword);
    if (!validation.isValid) {
      throw new ValidationError(validation.errors.join('; '), validation.errors);
    }

    user.password_hash = newPassword;
    user.token_version += 1;
    await authRepository.saveUser(user);
  }
}

export default new AuthService();
