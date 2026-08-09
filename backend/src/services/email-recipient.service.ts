import EmailRecipient from "../database/models/EmailRecipient";
import {
  EmailRecipient as EmailRecipientType,
  CreateEmailRecipientDTO,
  UpdateEmailRecipientDTO,
} from "../types/email.types";
import { NotFoundError, ConflictError } from "../types/auth.types";

/**
 * Email Recipient Service
 * Quản lý danh sách người nhận email thông báo
 */
const emailRecipientService = {
  /**
   * Lấy tất cả người nhận của user
   */
  async getAll(userId: string): Promise<EmailRecipientType[]> {
    const recipients = await EmailRecipient.findAll({
      where: { createdBy: userId },
      order: [["createdAt", "DESC"]],
    });

    return recipients.map(this.toResponse);
  },

  /**
   * Lấy tất cả người nhận đang active
   */
  async getAllActive(userId: string): Promise<EmailRecipientType[]> {
    const recipients = await EmailRecipient.findAll({
      where: { createdBy: userId, isActive: true },
      order: [["createdAt", "DESC"]],
    });

    return recipients.map(this.toResponse);
  },

  /**
   * Lấy người nhận theo ID
   */
  async getById(
    id: string,
    userId: string,
  ): Promise<EmailRecipientType> {
    const recipient = await EmailRecipient.findOne({
      where: { id, createdBy: userId },
    });

    if (!recipient) {
      throw new NotFoundError("Email recipient not found");
    }

    return this.toResponse(recipient);
  },

  /**
   * Thêm người nhận mới
   */
  async create(
    dto: CreateEmailRecipientDTO,
    userId: string,
  ): Promise<EmailRecipientType> {
    // Check duplicate email
    const existing = await EmailRecipient.findOne({
      where: { email: dto.email, createdBy: userId },
    });

    if (existing) {
      throw new ConflictError(
        "This email address already exists in your recipient list",
      );
    }

    const recipient = await EmailRecipient.create({
      email: dto.email,
      name: dto.name,
      notifyOnBackupSuccess: dto.notifyOnBackupSuccess !== false,
      notifyOnBackupFailure: dto.notifyOnBackupFailure !== false,
      notifyOnRestoreSuccess: dto.notifyOnRestoreSuccess !== false,
      notifyOnRestoreFailure: dto.notifyOnRestoreFailure !== false,
      createdBy: userId,
    } as any);

    return this.toResponse(recipient);
  },

  /**
   * Cập nhật người nhận
   */
  async update(
    id: string,
    dto: UpdateEmailRecipientDTO,
    userId: string,
  ): Promise<EmailRecipientType> {
    const recipient = await EmailRecipient.findOne({
      where: { id, createdBy: userId },
    });

    if (!recipient) {
      throw new NotFoundError("Email recipient not found");
    }

    // Check duplicate email if changing
    if (dto.email && dto.email !== recipient.email) {
      const existing = await EmailRecipient.findOne({
        where: { email: dto.email, createdBy: userId },
      });

      if (existing) {
        throw new ConflictError(
          "This email address already exists in your recipient list",
        );
      }
    }

    await recipient.update(dto);
    return this.toResponse(recipient);
  },

  /**
   * Toggle active/inactive
   */
  async toggle(
    id: string,
    userId: string,
  ): Promise<EmailRecipientType> {
    const recipient = await EmailRecipient.findOne({
      where: { id, createdBy: userId },
    });

    if (!recipient) {
      throw new NotFoundError("Email recipient not found");
    }

    await recipient.update({ isActive: !recipient.isActive });
    return this.toResponse(recipient);
  },

  /**
   * Xóa người nhận
   */
  async delete(id: string, userId: string): Promise<void> {
    const recipient = await EmailRecipient.findOne({
      where: { id, createdBy: userId },
    });

    if (!recipient) {
      throw new NotFoundError("Email recipient not found");
    }

    await recipient.destroy();
  },

  /**
   * Lấy danh sách email active cho việc gửi thông báo
   * Trả về email[] đã filter theo notification type
   */
  async getActiveEmailsForNotification(
    userId: string,
    notificationType: "backup_success" | "backup_failure" | "restore_success" | "restore_failure",
  ): Promise<{ email: string; name: string | null }[]> {
    const recipients = await EmailRecipient.findAll({
      where: { createdBy: userId, isActive: true },
    });

    return recipients
      .filter((r) => {
        switch (notificationType) {
          case "backup_success":
            return r.notifyOnBackupSuccess;
          case "backup_failure":
            return r.notifyOnBackupFailure;
          case "restore_success":
            return r.notifyOnRestoreSuccess;
          case "restore_failure":
            return r.notifyOnRestoreFailure;
          default:
            return false;
        }
      })
      .map((r) => ({
        email: r.email,
        name: r.name,
      }));
  },

  /**
   * Chuyển đổi model sang response object
   */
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
