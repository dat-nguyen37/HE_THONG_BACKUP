import speakeasy from "speakeasy";
import bcrypt from "bcryptjs";
import TwoFactorConfig from "../database/models/TwoFactorConfig";
import encryptionService from "./encryption.service";
import { NotFoundError, AppError } from "../types/auth.types";
import {
  TwoFactorSetupResponse,
  TwoFactorStatus,
  TwoFactorConfigResponse,
} from "../types/two-factor.types";

const APP_NAME = "WebBackupManager";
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
    // Check if 2FA already enabled
    const existing = await TwoFactorConfig.findOne({
      where: { userId, isEnabled: true },
    });
    if (existing) {
      throw new AppError("2FA is already enabled", 400, "2FA_ALREADY_ENABLED");
    }

    // Generate TOTP secret
    const secret = speakeasy.generateSecret({
      name: `${APP_NAME} (${userEmail})`,
      issuer: APP_NAME,
      length: 20,
    });

    // Return otpauth URL (frontend will render QR code)
    const qrCodeUrl = secret.otpauth_url!;

    // Generate backup codes
    const backupCodes = this.generateBackupCodes();
    const backupCodesHash = await this.hashBackupCodes(backupCodes);

    // Encrypt secret
    const { encrypted, iv, tag } = encryptionService.encrypt(secret.base32);

    // Save or update config
    const [config, created] = await TwoFactorConfig.findOrCreate({
      where: { userId },
      defaults: {
        userId,
        secretEncrypted: encrypted,
        encryptionIv: iv,
        encryptionTag: tag,
        backupCodesHash,
        isEnabled: false,
      } as any,
    });

    if (!created) {
      await config.update({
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
    const config = await TwoFactorConfig.findOne({
      where: { userId },
    });
    if (!config) {
      throw new NotFoundError("2FA setup not found. Please setup 2FA first.");
    }

    if (config.isEnabled) {
      throw new AppError("2FA is already enabled", 400, "2FA_ALREADY_ENABLED");
    }

    // Decrypt secret
    const secret = encryptionService.decrypt(
      config.secretEncrypted,
      config.encryptionIv,
      config.encryptionTag
    );

    // Verify TOTP code
    const verified = speakeasy.totp.verify({
      secret,
      encoding: "base32",
      token: code,
      window: 1, // Allow ±30 seconds
    });

    if (!verified) {
      throw new AppError("Invalid verification code", 400, "INVALID_2FA_CODE");
    }

    // Enable 2FA
    await config.update({
      isEnabled: true,
      enabledAt: new Date(),
    });

    return this.getStatus(userId);
  },

  /**
   * Verify TOTP code (for login or other operations)
   */
  async verifyToken(userId: string, code: string): Promise<boolean> {
    const config = await TwoFactorConfig.findOne({
      where: { userId, isEnabled: true },
    });
    if (!config) {
      return false;
    }

    // Decrypt secret
    const secret = encryptionService.decrypt(
      config.secretEncrypted,
      config.encryptionIv,
      config.encryptionTag
    );

    // Verify TOTP code
    const verified = speakeasy.totp.verify({
      secret,
      encoding: "base32",
      token: code,
      window: 1,
    });

    if (verified) {
      // Update last used
      await config.update({ lastUsedAt: new Date() });
    }

    return verified;
  },

  /**
   * Verify backup code
   */
  async verifyBackupCode(userId: string, code: string): Promise<boolean> {
    const config = await TwoFactorConfig.findOne({
      where: { userId, isEnabled: true },
    });
    if (!config || !config.backupCodesHash || config.backupCodesHash.length === 0) {
      return false;
    }

    // Check each backup code
    for (let i = 0; i < config.backupCodesHash.length; i++) {
      const hash = config.backupCodesHash[i];
      const match = await bcrypt.compare(code, hash);
      if (match) {
        // Remove used backup code
        const newCodes = config.backupCodesHash.filter((_, index) => index !== i);
        await config.update({ backupCodesHash: newCodes });
        return true;
      }
    }

    return false;
  },

  /**
   * Disable 2FA
   */
  async disable(userId: string, password: string, code: string): Promise<void> {
    const config = await TwoFactorConfig.findOne({
      where: { userId, isEnabled: true },
    });
    if (!config) {
      throw new AppError("2FA is not enabled", 400, "2FA_NOT_ENABLED");
    }

    // Verify TOTP code
    const verified = await this.verifyToken(userId, code);
    if (!verified) {
      throw new AppError("Invalid verification code", 400, "INVALID_2FA_CODE");
    }

    // Disable 2FA
    await config.update({
      isEnabled: false,
      backupCodesHash: [],
    });
  },

  /**
   * Get 2FA status
   */
  async getStatus(userId: string): Promise<TwoFactorStatus> {
    const config = await TwoFactorConfig.findOne({
      where: { userId },
    });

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
    const config = await TwoFactorConfig.findOne({
      where: { userId, isEnabled: true },
    });
    if (!config) {
      throw new AppError("2FA is not enabled", 400, "2FA_NOT_ENABLED");
    }

    // Generate new backup codes
    const backupCodes = this.generateBackupCodes();
    const backupCodesHash = await this.hashBackupCodes(backupCodes);

    // Update config
    await config.update({ backupCodesHash });

    return backupCodes;
  },

  /**
   * Generate backup codes
   */
  generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < BACKUP_CODES_COUNT; i++) {
      const code = this.randomString(BACKUP_CODE_LENGTH);
      codes.push(code);
    }
    return codes;
  },

  /**
   * Generate random string
   */
  randomString(length: number): string {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  },

  /**
   * Hash backup codes
   */
  async hashBackupCodes(codes: string[]): Promise<string[]> {
    const hashes: string[] = [];
    for (const code of codes) {
      const hash = await bcrypt.hash(code, SALT_ROUNDS);
      hashes.push(hash);
    }
    return hashes;
  },
};

export default twoFactorService;
