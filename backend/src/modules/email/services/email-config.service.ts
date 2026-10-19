import emailConfigRepository from '../repositories/email-config.repository';
import encryptionService from "../../connection/services/encryption.service";
import {
  EmailConfig as EmailConfigType,
  CreateEmailConfigDTO,
  UpdateEmailConfigDTO,
} from "../types/email.types";
import { NotFoundError } from "../../auth/types/auth.types";

/**
 * Email Config Service
 * Quản lý cấu hình SMTP (người gửi)
 */
const emailConfigService = {
  async getByUserId(userId: string): Promise<EmailConfigType | null> {
    const config = await emailConfigRepository.findByUserId(userId);
    if (!config) return null;
    return this.toResponse(config);
  },

  async upsert(
    dto: CreateEmailConfigDTO | UpdateEmailConfigDTO,
    userId: string,
  ): Promise<EmailConfigType> {
    const existing = await emailConfigRepository.findByUserId(userId);

    if (existing) {
      const updateData: any = { ...dto };

      if (dto.smtpPassword && dto.smtpPassword.trim() !== '') {
        const { encrypted, iv, tag } = encryptionService.encrypt(dto.smtpPassword);
        updateData.smtpPasswordEncrypted = encrypted;
        updateData.encryptionIv = iv;
        updateData.encryptionTag = tag;
      }
      delete updateData.smtpPassword;

      await emailConfigRepository.update(existing, updateData);
      return this.toResponse(existing);
    } else {
      if (!dto.smtpPassword) {
        throw new Error("SMTP password is required for new configuration");
      }

      const { encrypted, iv, tag } = encryptionService.encrypt(dto.smtpPassword);

      const config = await emailConfigRepository.create({
        smtpHost: dto.smtpHost,
        smtpPort: dto.smtpPort || 587,
        smtpSecure: dto.smtpSecure || false,
        smtpUser: dto.smtpUser,
        smtpPasswordEncrypted: encrypted,
        encryptionIv: iv,
        encryptionTag: tag,
        smtpFromEmail: dto.smtpFromEmail,
        smtpFromName: dto.smtpFromName || "InfraHub",
        createdBy: userId,
      });

      return this.toResponse(config);
    }
  },

  async delete(userId: string): Promise<void> {
    const config = await emailConfigRepository.findByUserId(userId);
    if (!config) {
      throw new NotFoundError("Email configuration not found");
    }
    await emailConfigRepository.delete(config);
  },

  toResponse(config: any): EmailConfigType {
    return {
      id: config.id,
      smtpHost: config.smtpHost,
      smtpPort: config.smtpPort,
      smtpSecure: config.smtpSecure,
      smtpUser: config.smtpUser,
      smtpFromEmail: config.smtpFromEmail,
      smtpFromName: config.smtpFromName,
      isActive: config.isActive,
      lastTestedAt: config.lastTestedAt,
      lastTestStatus: config.lastTestStatus,
      lastTestError: config.lastTestError,
      createdBy: config.createdBy,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  },

  async getDecryptedConfig(userId: string): Promise<(EmailConfigType & { smtpPassword: string }) | null> {
    const config = await emailConfigRepository.findByUserId(userId);
    return config ? this.decryptConfig(config) : null;
  },

  /**
   * SMTP cho email hệ thống (quên mật khẩu): ưu tiên cấu hình của chính user,
   * không có thì dùng cấu hình bất kỳ đã thiết lập (thường của admin).
   */
  async getDecryptedSystemConfig(preferUserId: string): Promise<(EmailConfigType & { smtpPassword: string }) | null> {
    const config =
      (await emailConfigRepository.findByUserId(preferUserId)) ||
      (await emailConfigRepository.findLatest());
    return config ? this.decryptConfig(config) : null;
  },

  decryptConfig(config: any): EmailConfigType & { smtpPassword: string } {
    const password = encryptionService.decrypt(
      config.smtpPasswordEncrypted,
      (config as any).encryptionIv,
      (config as any).encryptionTag,
    );

    return {
      ...this.toResponse(config),
      smtpPassword: password,
    };
  },
};

export default emailConfigService;
