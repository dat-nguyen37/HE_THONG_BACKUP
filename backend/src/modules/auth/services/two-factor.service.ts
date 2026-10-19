import speakeasy from "speakeasy";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import User from "../../../database/models/User";
import twoFactorRepository from "../repositories/two-factor.repository";
import encryptionService from "../../connection/services/encryption.service";
import { NotFoundError, AppError } from "../../auth/types/auth.types";
import {
  TwoFactorSetupResponse,
  TwoFactorStatus,
} from "../types/two-factor.types";

const APP_NAME = "InfraHub";
const BACKUP_CODES_COUNT = 8;
const BACKUP_CODE_LENGTH = 8;
const SALT_ROUNDS = 10;

/**
 * Two-Factor Authentication Service
 * Logic cho TOTP 2FA và backup codes
 */
const twoFactorService = {
  /**
   * Setup 2FA - Generate secret, QR code, backup codes
   */
  async setup(userId: string, userEmail: string): Promise<TwoFactorSetupResponse> {
    const existing = await twoFactorRepository.findEnabledByUserId(userId);
    if (existing) {
      throw new AppError("2FA is already enabled", 400, "2FA_ALREADY_ENABLED");
    }

    const secret = speakeasy.generateSecret({
      name: `${APP_NAME} (${userEmail})`,
      issuer: APP_NAME,
      length: 20,
    });

    const qrCodeUrl = secret.otpauth_url!;

    const backupCodes = this.generateBackupCodes();
    const backupCodesHash = await this.hashBackupCodes(backupCodes);

    const { encrypted, iv, tag } = encryptionService.encrypt(secret.base32);

    const { config, created } = await twoFactorRepository.findOrCreate(userId, {
      userId,
      secretEncrypted: encrypted,
      encryptionIv: iv,
      encryptionTag: tag,
      backupCodesHash,
      isEnabled: false,
    } as any);

    if (!created) {
      await twoFactorRepository.updateConfig(config, {
        secretEncrypted: encrypted,
        encryptionIv: iv,
        encryptionTag: tag,
        backupCodesHash,
        isEnabled: false,
      });
    }

    return {
      qrCodeUrl,
      secret: secret.base32,
      backupCodes,
    };
  },

  /**
   * Verify TOTP and enable 2FA
   */
  async verifyAndEnable(userId: string, code: string): Promise<TwoFactorStatus> {
    const config = await twoFactorRepository.findByUserId(userId);
    if (!config) {
      throw new NotFoundError("2FA setup not found. Please setup 2FA first.");
    }

    if (config.isEnabled) {
      throw new AppError("2FA is already enabled", 400, "2FA_ALREADY_ENABLED");
    }

    const secret = encryptionService.decrypt(
      config.secretEncrypted,
      config.encryptionIv,
      config.encryptionTag
    );

    const verified = speakeasy.totp.verify({
      secret,
      encoding: "base32",
      token: code,
      window: 1,
    });

    if (!verified) {
      throw new AppError("Invalid verification code", 400, "INVALID_2FA_CODE");
    }

    await twoFactorRepository.updateConfig(config, {
      isEnabled: true,
      enabledAt: new Date(),
    });

    return this.getStatus(userId);
  },

  /**
   * Verify TOTP code
   */
  async verifyToken(userId: string, code: string): Promise<boolean> {
    const config = await twoFactorRepository.findEnabledByUserId(userId);
    if (!config) {
      return false;
    }

    const secret = encryptionService.decrypt(
      config.secretEncrypted,
      config.encryptionIv,
      config.encryptionTag
    );

    const verified = speakeasy.totp.verify({
      secret,
      encoding: "base32",
      token: code,
      window: 1,
    });

    if (verified) {
      await twoFactorRepository.updateConfig(config, { lastUsedAt: new Date() });
    }

    return verified;
  },

  /**
   * Verify backup code
   */
  async verifyBackupCode(userId: string, code: string): Promise<boolean> {
    const config = await twoFactorRepository.findEnabledByUserId(userId);
    if (!config || !config.backupCodesHash || config.backupCodesHash.length === 0) {
      return false;
    }

    for (let i = 0; i < config.backupCodesHash.length; i++) {
      const hash = config.backupCodesHash[i];
      const match = await bcrypt.compare(code, hash);
      if (match) {
        const newCodes = config.backupCodesHash.filter((_, index) => index !== i);
        await twoFactorRepository.updateConfig(config, { backupCodesHash: newCodes });
        return true;
      }
    }

    return false;
  },

  /**
   * Disable 2FA
   */
  async disable(userId: string, password: string, code: string): Promise<void> {
    const config = await twoFactorRepository.findEnabledByUserId(userId);
    if (!config) {
      throw new AppError("2FA is not enabled", 400, "2FA_NOT_ENABLED");
    }

    // Tắt 2FA yêu cầu cả mật khẩu hiện tại (trước đây tham số password bị bỏ qua)
    const user = await User.findByPk(userId);
    if (!user || !password || !(await user.comparePassword(password))) {
      throw new AppError("Mật khẩu không chính xác", 400, "INVALID_PASSWORD");
    }

    const verified = await this.verifyToken(userId, code);
    if (!verified) {
      throw new AppError("Invalid verification code", 400, "INVALID_2FA_CODE");
    }

    await twoFactorRepository.updateConfig(config, {
      isEnabled: false,
      backupCodesHash: [],
    });
  },

  /**
   * Get 2FA status
   */
  async getStatus(userId: string): Promise<TwoFactorStatus> {
    const config = await twoFactorRepository.findByUserId(userId);

    if (!config) {
      return {
        isEnabled: false,
        enabledAt: null,
        lastUsedAt: null,
        backupCodesRemaining: 0,
      };
    }

    return {
      isEnabled: config.isEnabled,
      enabledAt: config.enabledAt,
      lastUsedAt: config.lastUsedAt,
      backupCodesRemaining: config.backupCodesHash?.length || 0,
    };
  },

  /**
   * Regenerate backup codes
   */
  async regenerateBackupCodes(userId: string): Promise<string[]> {
    const config = await twoFactorRepository.findEnabledByUserId(userId);
    if (!config) {
      throw new AppError("2FA is not enabled", 400, "2FA_NOT_ENABLED");
    }

    const backupCodes = this.generateBackupCodes();
    const backupCodesHash = await this.hashBackupCodes(backupCodes);

    await twoFactorRepository.updateConfig(config, { backupCodesHash });

    return backupCodes;
  },

  generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < BACKUP_CODES_COUNT; i++) {
      codes.push(this.randomString(BACKUP_CODE_LENGTH));
    }
    return codes;
  },

  randomString(length: number): string {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < length; i++) {
      // crypto.randomInt: ngẫu nhiên an toàn mật mã (Math.random đoán được)
      result += chars.charAt(crypto.randomInt(chars.length));
    }
    return result;
  },

  async hashBackupCodes(codes: string[]): Promise<string[]> {
    const hashes: string[] = [];
    for (const code of codes) {
      hashes.push(await bcrypt.hash(code, SALT_ROUNDS));
    }
    return hashes;
  },
};

export default twoFactorService;
