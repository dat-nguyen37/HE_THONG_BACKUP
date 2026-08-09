import EmailConfig from "../database/models/EmailConfig";
import encryptionService from "./encryption.service";
import {
  EmailConfig as EmailConfigType,
  CreateEmailConfigDTO,
  UpdateEmailConfigDTO,
} from "../types/email.types";
import { NotFoundError, ConflictError } from "../types/auth.types";

/**
 * Email Config Service
 * Quản lý cấu hình SMTP (người gửi)
 */
const emailConfigService = {
  /**
   * Lấy cấu hình email của user
   */
  async getByUserId(userId: string): Promise<EmailConfigType | null> {
    const config = await EmailConfig.findOne({
      where: { createdBy: userId },
    });

    if (!config) return null;

    return this.toResponse(config);
  },

  /**
   * Tạo hoặc cập nhật cấu hình email
   * (Mỗi user chỉ có 1 config)
   */
  async upsert(
    dto: CreateEmailConfigDTO | UpdateEmailConfigDTO,
    userId: string,
  ): Promise<EmailConfigType> {
    const existing = await EmailConfig.findOne({
      where: { createdBy: userId },
    });

    if (existing) {
      // Update - password is optional on update
      const updateData: any = { ...dto };

      // Encrypt password only if provided (not empty)
      if (dto.smtpPassword && dto.smtpPassword.trim() !== '') {
        const { encrypted, iv, tag } = encryptionService.encrypt(
          dto.smtpPassword,
        );
        updateData.smtpPasswordEncrypted = encrypted;
        updateData.encryptionIv = iv;
        updateData.encryptionTag = tag;
      }
      // Remove smtpPassword from update data (not a DB field)
      delete updateData.smtpPassword;

      await existing.update(updateData);
      return this.toResponse(existing);
    } else {
      // Create
      if (!dto.smtpPassword) {
        throw new Error("SMTP password is required for new configuration");
      }

      const { encrypted, iv, tag } = encryptionService.encrypt(
        dto.smtpPassword,
      );

      const config = await EmailConfig.create({
        smtpHost: dto.smtpHost,
        smtpPort: dto.smtpPort || 587,
        smtpSecure: dto.smtpSecure || false,
        smtpUser: dto.smtpUser,
        smtpPasswordEncrypted: encrypted,
        encryptionIv: iv,
        encryptionTag: tag,
        smtpFromEmail: dto.smtpFromEmail,
        smtpFromName: dto.smtpFromName || "WebBackupManager",
        createdBy: userId,
      } as any);

      return this.toResponse(config);
    }
  },

  /**
   * Xóa cấu hình email
   */
  async delete(userId: string): Promise<void> {
    const config = await EmailConfig.findOne({
      where: { createdBy: userId },
    });

    if (!config) {
      throw new NotFoundError("Email configuration not found");
    }

    await config.destroy();
  },

  /**
   * Chuyển đổi model sang response object
   * Không trả về password plain text
   */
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

  /**
   * Lấy SMTP config đã decrypt password (dùng internal)
   * Chỉ dùng khi gửi email, KHÔNG export ra API
   */
  async getDecryptedConfig(userId: string): Promise<(EmailConfigType & { smtpPassword: string }) | null> {
    const config = await EmailConfig.findOne({
      where: { createdBy: userId, isActive: true },
    });

    if (!config) return null;

    // Decrypt password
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
