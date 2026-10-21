import type { NotificationType } from "../types/email.types";
import emailRecipientRepository from '../repositories/email-recipient.repository';
import {
  EmailRecipient as EmailRecipientType,
  CreateEmailRecipientDTO,
  UpdateEmailRecipientDTO,
} from "../types/email.types";
import { NotFoundError, ConflictError } from "../../auth/types/auth.types";

/**
 * Email Recipient Service
 * Quản lý danh sách người nhận email thông báo
 */
const emailRecipientService = {
  async getAll(userId: string): Promise<EmailRecipientType[]> {
    const recipients = await emailRecipientRepository.findAllByUser(userId);
    return recipients.map(this.toResponse);
  },

  async getAllActive(userId: string): Promise<EmailRecipientType[]> {
    const recipients = await emailRecipientRepository.findActiveByUser(userId);
    return recipients.map(this.toResponse);
  },

  async getById(id: string, userId: string): Promise<EmailRecipientType> {
    const recipient = await emailRecipientRepository.findById(id);
    if (!recipient || recipient.createdBy !== userId) {
      throw new NotFoundError("Email recipient not found");
    }
    return this.toResponse(recipient);
  },

  async create(
    dto: CreateEmailRecipientDTO,
    userId: string,
  ): Promise<EmailRecipientType> {
    const existing = await emailRecipientRepository.findByEmailAndUser(dto.email, userId);
    if (existing) {
      throw new ConflictError(
        "This email address already exists in your recipient list",
      );
    }

    const recipient = await emailRecipientRepository.create({
      email: dto.email,
      name: dto.name,
      notifyOnBackupSuccess: dto.notifyOnBackupSuccess !== false,
      notifyOnBackupFailure: dto.notifyOnBackupFailure !== false,
      notifyOnRestoreSuccess: dto.notifyOnRestoreSuccess !== false,
      notifyOnRestoreFailure: dto.notifyOnRestoreFailure !== false,
      createdBy: userId,
    });

    return this.toResponse(recipient);
  },

  async update(
    id: string,
    dto: UpdateEmailRecipientDTO,
    userId: string,
  ): Promise<EmailRecipientType> {
    const recipient = await emailRecipientRepository.findById(id);
    if (!recipient || recipient.createdBy !== userId) {
      throw new NotFoundError("Email recipient not found");
    }

    if (dto.email && dto.email !== recipient.email) {
      const existing = await emailRecipientRepository.findByEmailAndUser(dto.email, userId);
      if (existing) {
        throw new ConflictError(
          "This email address already exists in your recipient list",
        );
      }
    }

    await emailRecipientRepository.update(recipient, dto);
    return this.toResponse(recipient);
  },

  async toggle(id: string, userId: string): Promise<EmailRecipientType> {
    const recipient = await emailRecipientRepository.findById(id);
    if (!recipient || recipient.createdBy !== userId) {
      throw new NotFoundError("Email recipient not found");
    }

    await emailRecipientRepository.toggleActive(recipient);
    return this.toResponse(recipient);
  },

  async delete(id: string, userId: string): Promise<void> {
    const recipient = await emailRecipientRepository.findById(id);
    if (!recipient || recipient.createdBy !== userId) {
      throw new NotFoundError("Email recipient not found");
    }
    await emailRecipientRepository.delete(recipient);
  },

  async getActiveEmailsForNotification(
    userId: string,
    notificationType: NotificationType,
  ): Promise<{ email: string; name: string | null }[]> {
    const recipients = await emailRecipientRepository.findActiveByUser(userId);

    return recipients
      .filter((r: any) => {
        switch (notificationType) {
          case "backup_success": return r.notifyOnBackupSuccess;
          case "backup_failure": return r.notifyOnBackupFailure;
          case "restore_success": return r.notifyOnRestoreSuccess;
          case "restore_failure": return r.notifyOnRestoreFailure;
          // Không có cột riêng cho từng người nhận → gửi cho ai đang nhận "Sao lưu thất bại"
          case "schedule_missed": return r.notifyOnBackupFailure;
          default: return false;
        }
      })
      .map((r: any) => ({
        email: r.email,
        name: r.name,
      }));
  },

  toResponse(recipient: any): EmailRecipientType {
    return {
      id: recipient.id,
      email: recipient.email,
      name: recipient.name,
      notifyOnBackupSuccess: recipient.notifyOnBackupSuccess,
      notifyOnBackupFailure: recipient.notifyOnBackupFailure,
      notifyOnRestoreSuccess: recipient.notifyOnRestoreSuccess,
      notifyOnRestoreFailure: recipient.notifyOnRestoreFailure,
      isActive: recipient.isActive,
      isVerified: recipient.isVerified,
      verifiedAt: recipient.verifiedAt,
      createdBy: recipient.createdBy,
      createdAt: recipient.createdAt,
      updatedAt: recipient.updatedAt,
    };
  },
};

export default emailRecipientService;
