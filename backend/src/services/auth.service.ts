import { TokenService, TokenPayload } from './token.service';
import { PasswordService } from './password.service';
import { User, RefreshToken, LoginHistory, TwoFactorConfig } from '../database/models';
import twoFactorService from './two-factor.service';
import {
  LoginDTO,
  LoginResponse,
  UserResponse,
  TokenPair,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  TwoFactorError,
} from '../types/auth.types';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

// Constants
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

/**
 * Auth Service
 * Main business logic cho authentication
 */
export class AuthService {
  /**
   * Login
   * @param data - Login credentials
   * @param ipAddress - Client IP address
   * @param userAgent - Client user agent
   * @returns LoginResponse with user info and tokens
   */
  async login(
    data: LoginDTO,
    ipAddress: string,
    userAgent: string | null
  ): Promise<LoginResponse> {
    // 1. Find user by username
    const user = await User.findOne({ where: { username: data.username } });

    if (!user) {
      // Log failed attempt (user not found)
      await LoginHistory.create({
        username: data.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'failed_password',
        failure_reason: 'User not found',
      });
      throw new UnauthorizedError('Tên đăng nhập không tồn tại');
    }

    // 2. Check if account is locked
    if (user.isLocked()) {
      await LoginHistory.create({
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
      await LoginHistory.create({
        user_id: user.id,
        username: user.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'failed_inactive',
        failure_reason: 'Account inactive',
      });
      throw new ForbiddenError('Tài khoản đã bị vô hiệu hóa');
    }

    // 4. Verify password
    const isPasswordValid = await user.comparePassword(data.password);

    if (!isPasswordValid) {
      // Increment login attempts
      user.login_attempts += 1;

      // Lock account if max attempts reached
      if (user.login_attempts >= MAX_LOGIN_ATTEMPTS) {
        user.status = 'locked';
        user.locked_until = new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000);
        await user.save();

        await LoginHistory.create({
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

      await user.save();

      await LoginHistory.create({
        user_id: user.id,
        username: user.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'failed_password',
        failure_reason: 'Invalid password',
      });

      throw new UnauthorizedError('Mật khẩu không chính xác');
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
    await user.save();

    // 7. Check if 2FA is enabled
    const twoFactorConfig = await TwoFactorConfig.findOne({
      where: { userId: user.id, isEnabled: true },
    });

    if (twoFactorConfig) {
      // 2FA enabled - return temp token for 2FA verification
      const tempTokenPayload: TokenPayload = {
        userId: user.id,
        username: user.username,
        role: user.role as 'admin' | 'viewer',
      };

      const tempToken = TokenService.generateTempToken(tempTokenPayload);

      // Log pending 2FA login
      await LoginHistory.create({
        user_id: user.id,
        username: user.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'pending_2fa',
      });

      return {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.full_name,
          role: user.role as 'admin' | 'viewer',
          status: user.status as 'active' | 'locked' | 'inactive',
          lastLoginAt: user.last_login_at,
          createdAt: user.created_at,
        },
        requires2fa: true,
        tempToken,
      } as any;
    }

    // 8. Generate tokens (no 2FA)
    const tokenPayload: TokenPayload = {
      userId: user.id,
      username: user.username,
      role: user.role as 'admin' | 'viewer',
    };

    const { accessToken, refreshToken, refreshTokenExpiresAt, refreshTokenJti } =
      TokenService.generateTokenPair(
        tokenPayload,
        user.token_version,
        data.rememberMe || false
      );

    // 9. Store refresh token in database
    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    await RefreshToken.create({
      user_id: user.id,
      token_hash: refreshTokenHash,
      expires_at: refreshTokenExpiresAt,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

    // 10. Log successful login
    await LoginHistory.create({
      user_id: user.id,
      username: user.username,
      ip_address: ipAddress,
      user_agent: userAgent,
      status: 'success',
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.full_name,
        role: user.role as 'admin' | 'viewer',
        status: user.status as 'active' | 'locked' | 'inactive',
        lastLoginAt: user.last_login_at,
        createdAt: user.created_at,
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /**
   * Verify 2FA and complete login
   * @param tempToken - Temporary token from login
   * @param code - TOTP code or backup code
   * @param ipAddress - Client IP address
   * @param userAgent - Client user agent
   * @returns LoginResponse with user info and tokens
   */
  async verifyTwoFactor(
    tempToken: string,
    code: string,
    ipAddress: string,
    userAgent: string | null
  ): Promise<LoginResponse> {
    console.log('🔐 2FA verify - tempToken:', tempToken ? 'provided' : 'missing');

    // 1. Verify temp token
    const payload = TokenService.verifyAccessToken(tempToken);
    console.log('🔐 2FA verify - payload:', payload);

    // 2. Check if it's a 2FA temp token
    if ((payload as any).purpose !== '2fa') {
      console.log('🔐 2FA verify - invalid purpose:', (payload as any).purpose);
      throw new TwoFactorError('Invalid token purpose');
    }

    // 3. Find user
    const user = await User.findByPk(payload.userId);
    if (!user) {
      throw new UnauthorizedError('User không tồn tại');
    }

    // 4. Verify 2FA code (TOTP or backup)
    let verified = await twoFactorService.verifyToken(user.id, code);

    if (!verified) {
      // Try backup code
      verified = await twoFactorService.verifyBackupCode(user.id, code);
    }

    if (!verified) {
      // Log failed 2FA attempt
      await LoginHistory.create({
        user_id: user.id,
        username: user.username,
        ip_address: ipAddress,
        user_agent: userAgent,
        status: 'failed_2fa',
        failure_reason: 'Invalid 2FA code',
      });

      throw new TwoFactorError('Mã xác thực không chính xác');
    }

    // 5. Generate tokens
    const tokenPayload: TokenPayload = {
      userId: user.id,
      username: user.username,
      role: user.role as 'admin' | 'viewer',
    };

    const { accessToken, refreshToken, refreshTokenExpiresAt } =
      TokenService.generateTokenPair(
        tokenPayload,
        user.token_version,
        false
      );

    // 6. Store refresh token
    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await RefreshToken.create({
      user_id: user.id,
      token_hash: refreshTokenHash,
      expires_at: refreshTokenExpiresAt,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

    // 7. Log successful login
    await LoginHistory.create({
      user_id: user.id,
      username: user.username,
      ip_address: ipAddress,
      user_agent: userAgent,
      status: 'success',
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.full_name,
        role: user.role as 'admin' | 'viewer',
        status: user.status as 'active' | 'locked' | 'inactive',
        lastLoginAt: user.last_login_at,
        createdAt: user.created_at,
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /**
   * Refresh access token
   * @param refreshToken - Refresh token
   * @returns New token pair
   */
  async refreshToken(refreshToken: string): Promise<TokenPair> {
    // 1. Verify refresh token
    const payload = TokenService.verifyRefreshToken(refreshToken);

    // 2. Find user
    const user = await User.findByPk(payload.userId);

    if (!user) {
      throw new UnauthorizedError('User không tồn tại');
    }

    // 3. Check token version (for revocation)
    if (payload.tokenVersion !== user.token_version) {
      throw new UnauthorizedError('Token đã bị thu hồi');
    }

    // 4. Check user status
    if (user.status === 'locked') {
      throw new ForbiddenError('Tài khoản đã bị khóa');
    }

    if (user.status === 'inactive') {
      throw new ForbiddenError('Tài khoản đã bị vô hiệu hóa');
    }

    // 5. Check if refresh token exists in database and is not revoked
    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const storedToken = await RefreshToken.findOne({
      where: {
        token_hash: refreshTokenHash,
        user_id: user.id,
        is_revoked: false,
      },
    });

    if (!storedToken || storedToken.isExpired()) {
      throw new UnauthorizedError('Refresh token không hợp lệ hoặc đã hết hạn');
    }

    // 6. Generate new tokens
    const tokenPayload: TokenPayload = {
      userId: user.id,
      username: user.username,
      role: user.role as 'admin' | 'viewer',
    };

    const { accessToken, refreshToken: newRefreshToken } = TokenService.generateTokenPair(
      tokenPayload,
      user.token_version
    );

    // 7. Revoke old refresh token
    storedToken.is_revoked = true;
    await storedToken.save();

    // 8. Store new refresh token
    const newRefreshTokenHash = crypto.createHash('sha256').update(newRefreshToken).digest('hex');
    await RefreshToken.create({
      user_id: user.id,
      token_hash: newRefreshTokenHash,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Logout
   * @param userId - User ID
   * @param refreshToken - Refresh token to revoke
   */
  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      // Revoke specific refresh token
      const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
      await RefreshToken.update(
        { is_revoked: true },
        { where: { token_hash: refreshTokenHash, user_id: userId } }
      );
    } else {
      // Revoke all refresh tokens for this user
      await RefreshToken.update(
        { is_revoked: true },
        { where: { user_id: userId, is_revoked: false } }
      );
    }
  }

  /**
   * Get current user info
   * @param userId - User ID
   * @returns UserResponse
   */
  async getCurrentUser(userId: string): Promise<UserResponse> {
    const user = await User.findByPk(userId);

    if (!user) {
      throw new NotFoundError('User không tồn tại');
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.full_name,
      role: user.role as 'admin' | 'viewer',
      status: user.status as 'active' | 'locked' | 'inactive',
      lastLoginAt: user.last_login_at,
      createdAt: user.created_at,
    };
  }

  /**
   * Request password reset
   * @param email - User email
   * @returns Reset token (in production, send via email)
   */
  async requestPasswordReset(email: string): Promise<string> {
    const user = await User.findOne({ where: { email } });

    if (!user) {
      // Don't reveal if email exists (security)
      return '';
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    user.reset_token = resetToken;
    user.reset_token_expires = expiresAt;
    await user.save();

    // TODO: Send email with reset link
    // For now, return token (in production, send via email service)

    return resetToken;
  }

  /**
   * Reset password with token
   * @param token - Reset token
   * @param newPassword - New password
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    // 1. Find user by reset token
    const user = await User.findOne({
      where: {
        reset_token: token,
      },
    });

    if (!user || !user.isResetTokenValid()) {
      throw new UnauthorizedError('Link đặt lại mật khẩu đã hết hạn hoặc không hợp lệ');
    }

    // 2. Validate new password strength
    const validation = PasswordService.validateStrength(newPassword);
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }

    // 3. Update password (will be hashed by User model hook)
    user.password_hash = newPassword;
    user.reset_token = null;
    user.reset_token_expires = null;
    user.token_version += 1; // Invalidate all existing tokens
    await user.save();
  }

  /**
   * Change password (authenticated user)
   * @param userId - User ID
   * @param currentPassword - Current password
   * @param newPassword - New password
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    // 1. Find user
    const user = await User.findByPk(userId);

    if (!user) {
      throw new NotFoundError('User không tồn tại');
    }

    // 2. Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedError('Mật khẩu hiện tại không chính xác');
    }

    // 3. Validate new password strength
    const validation = PasswordService.validateStrength(newPassword);
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }

    // 4. Update password (will be hashed by User model hook)
    user.password_hash = newPassword;
    user.token_version += 1; // Invalidate all existing tokens
    await user.save();
  }
}

export default new AuthService();
