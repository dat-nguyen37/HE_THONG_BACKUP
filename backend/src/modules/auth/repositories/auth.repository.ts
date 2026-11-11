import crypto from 'crypto';
import Company from '../../../database/models/Company';
import User from '../../../database/models/User';
import RefreshToken from '../../../database/models/RefreshToken';
import LoginHistory from '../../../database/models/LoginHistory';
import TwoFactorConfig from '../../../database/models/TwoFactorConfig';

const COMPANY_INCLUDE = [
  { model: Company, as: 'company', attributes: ['id', 'code', 'name', 'isActive'] },
];

/**
 * Auth Repository
 * Database operations cho User, RefreshToken, LoginHistory
 */
const authRepository = {
  // ── User ────────────────────────────────────────────────────────────────

  async findUserByUsername(username: string): Promise<User | null> {
    return User.findOne({ where: { username }, include: COMPANY_INCLUDE });
  },

  async findUserByEmail(email: string): Promise<User | null> {
    return User.findOne({ where: { email }, include: COMPANY_INCLUDE });
  },

  async findUserById(userId: string): Promise<User | null> {
    return User.findByPk(userId, { include: COMPANY_INCLUDE });
  },

  async findUserByResetToken(token: string): Promise<User | null> {
    // DB chỉ lưu hash SHA-256 của reset token (lộ DB không dùng được link đặt lại)
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    return User.findOne({ where: { reset_token: tokenHash } });
  },

  async saveUser(user: User): Promise<void> {
    await user.save();
  },

  // ── RefreshToken ────────────────────────────────────────────────────────

  async createRefreshToken(data: {
    user_id: string;
    token_hash: string;
    expires_at: Date;
    ip_address?: string;
    user_agent?: string | null;
  }): Promise<void> {
    await RefreshToken.create(data as any);
  },

  async findRefreshToken(tokenHash: string, userId: string): Promise<any | null> {
    return RefreshToken.findOne({
      where: {
        token_hash: tokenHash,
        user_id: userId,
        is_revoked: false,
      },
    });
  },

  async revokeRefreshToken(tokenHash: string, userId: string): Promise<void> {
    await RefreshToken.update(
      { is_revoked: true },
      { where: { token_hash: tokenHash, user_id: userId } }
    );
  },

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await RefreshToken.update(
      { is_revoked: true },
      { where: { user_id: userId, is_revoked: false } }
    );
  },

  // ── LoginHistory ────────────────────────────────────────────────────────

  async createLoginHistory(data: {
    user_id?: string;
    username: string;
    ip_address: string;
    user_agent: string | null | undefined;
    status: string;
    failure_reason?: string;
  }): Promise<void> {
    await LoginHistory.create(data as any);
  },

  // ── TwoFactorConfig ─────────────────────────────────────────────────────

  async findTwoFactorConfig(userId: string): Promise<TwoFactorConfig | null> {
    return TwoFactorConfig.findOne({ where: { userId } });
  },

  async findEnabledTwoFactorConfig(userId: string): Promise<TwoFactorConfig | null> {
    return TwoFactorConfig.findOne({ where: { userId, isEnabled: true } });
  },
};

export default authRepository;
