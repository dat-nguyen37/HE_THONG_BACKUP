import notificationRepository from '../repositories/notification.repository';
import emailConfigService from "./email-config.service";
import emailRecipientService from "./email-recipient.service";
import emailService from "./email.service";
import {
  EmailTemplateData,
  NotificationType,
} from "../types/email.types";

const HOUR_MS = 60 * 60 * 1000;

/**
 * Giới hạn số thông báo email mỗi giờ (maxEmailsPerHour, theo từng user, cửa sổ trượt 1 giờ).
 * Đếm theo sự kiện (1 thông báo gửi cho nhiều người nhận vẫn tính 1). Trong bộ nhớ — khởi động lại thì đếm lại.
 */
const sentLog = new Map<string, number[]>();
const suppressedCount = new Map<string, number>();

/** true = được gửi (và ghi nhận lần gửi); false = đã vượt giới hạn */
export function takeEmailQuota(userId: string, maxPerHour: number, now = Date.now()): boolean {
  const recent = (sentLog.get(userId) ?? []).filter((t) => now - t < HOUR_MS);
  if (maxPerHour > 0 && recent.length >= maxPerHour) {
    sentLog.set(userId, recent);
    suppressedCount.set(userId, (suppressedCount.get(userId) ?? 0) + 1);
    return false;
  }
  recent.push(now);
  sentLog.set(userId, recent);
  return true;
}

/** Số thông báo đã bị bỏ qua từ lần gửi trước (đọc xong thì đặt lại 0) */
export function takeSuppressedCount(userId: string): number {
  const n = suppressedCount.get(userId) ?? 0;
  suppressedCount.delete(userId);
  return n;
}

const escapeHtml = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Notification Service
 * Xử lý logic gửi thông báo email cho backup/restore events
 */
const notificationService = {
  async ensurePreferences(userId: string) {
    return notificationRepository.findOrCreate(userId);
  },

  async getPreferences(userId: string) {
    return this.ensurePreferences(userId);
  },

  async updatePreferences(
    userId: string,
    updates: Partial<{
      notifyOnBackupSuccess: boolean;
      notifyOnBackupFailure: boolean;
      notifyOnRestoreSuccess: boolean;
      notifyOnRestoreFailure: boolean;
      notifyOnScheduleMissed: boolean;
      maxEmailsPerHour: number;
      missingBackupDays: number;
      storageWarningPercent: number;
    }>,
  ) {
    const prefs = await this.ensurePreferences(userId);
    await notificationRepository.update(prefs, updates);
    return prefs;
  },

  /**
   * Gửi thông báo backup thành công
   */
  async notifyBackupSuccess(
    data: EmailTemplateData,
    userId: string,
  ): Promise<void> {
    await this.sendNotification(
      userId,
      "backup_success",
      `✅ Backup Success: ${data.connectionName}`,
      this.renderBackupSuccessTemplate(data),
    );
  },

  /**
   * Gửi thông báo backup thất bại
   */
  async notifyBackupFailure(
    data: EmailTemplateData,
    userId: string,
    error?: Error,
  ): Promise<void> {
    const templateData = {
      ...data,
      errorMessage: error?.message || data.errorMessage || "Unknown error",
      failedAt: new Date().toISOString(),
    };

    await this.sendNotification(
      userId,
      "backup_failure",
      `❌ Backup Failed: ${data.connectionName}`,
      this.renderBackupFailureTemplate(templateData),
    );
  },

  /**
   * Gửi thông báo restore thành công
   */
  async notifyRestoreSuccess(
    data: EmailTemplateData,
    userId: string,
  ): Promise<void> {
    await this.sendNotification(
      userId,
      "restore_success",
      `✅ Restore Success: ${data.connectionName}`,
      this.renderRestoreSuccessTemplate(data),
    );
  },

  /**
   * Gửi thông báo restore thất bại
   */
  async notifyRestoreFailure(
    data: EmailTemplateData,
    userId: string,
    error?: Error,
  ): Promise<void> {
    const templateData = {
      ...data,
      errorMessage: error?.message || data.errorMessage || "Unknown error",
      failedAt: new Date().toISOString(),
    };

    await this.sendNotification(
      userId,
      "restore_failure",
      `❌ Restore Failed: ${data.connectionName}`,
      this.renderRestoreFailureTemplate(templateData),
    );
  },

  /**
   * Lịch chạy bị lỡ lượt (backend ngừng/quá tải lúc đến giờ) — scheduler vẫn chạy bù ngay sau đó
   */
  async notifyScheduleMissed(
    data: { scheduleName: string; scheduledAt: Date; delayMinutes: number },
    userId: string,
  ): Promise<void> {
    await this.sendNotification(
      userId,
      "schedule_missed",
      `⏰ Lịch chạy bị lỡ: ${data.scheduleName}`,
      this.renderScheduleMissedTemplate(data),
    );
  },

  /**
   * Gửi notification nội bộ
   */
  async sendNotification(
    userId: string,
    notificationType: NotificationType,
    subject: string,
    html: string,
  ): Promise<void> {
    try {
      // 1. Check global preference
      const prefs = await this.ensurePreferences(userId);
      const isEnabled = this.isNotificationEnabled(prefs, notificationType);

      if (!isEnabled) {
        console.log(`📧 Notification ${notificationType} disabled for user ${userId}`);
        return;
      }

      // 1.5 Giới hạn số email mỗi giờ
      if (!takeEmailQuota(userId, prefs.maxEmailsPerHour)) {
        console.log(`📧 Bỏ qua ${notificationType}: đã đạt ${prefs.maxEmailsPerHour} thông báo/giờ (user ${userId})`);
        return;
      }
      const suppressed = takeSuppressedCount(userId);
      if (suppressed > 0) {
        html = html.replace(
          /<body([^>]*)>/i,
          `<body$1><p style="max-width:600px;margin:0 auto 12px;padding:10px 14px;background:#fffbeb;border:1px solid #fcd34d;border-radius:6px;color:#92400e;font-family:Arial,sans-serif;font-size:13px;">Đã bỏ qua ${suppressed} thông báo trong giờ qua do vượt giới hạn ${prefs.maxEmailsPerHour} email/giờ (Cài đặt → Thông báo). Xem đầy đủ ở trang Cảnh báo / lịch sử sao lưu.</p>`,
        );
      }

      // 2. Get active recipients for this notification type
      const recipients = await emailRecipientService.getActiveEmailsForNotification(
        userId,
        notificationType,
      );

      if (recipients.length === 0) {
        console.log(`📧 No active recipients for notification ${notificationType}`);
        return;
      }

      // 3. Get SMTP config
      const smtpConfig = await emailConfigService.getDecryptedConfig(userId);
      if (!smtpConfig) {
        console.log(`📧 SMTP not configured for user ${userId}`);
        return;
      }

      // 4. Send to each recipient
      for (const recipient of recipients) {
        await emailService.sendEmail(
          {
            to: recipient.email,
            subject,
            html,
          },
          smtpConfig,
        );
      }

      console.log(`📧 Notification ${notificationType} sent to ${recipients.length} recipient(s)`);
    } catch (error: any) {
      console.error(`❌ Failed to send notification ${notificationType}:`, error.message);
      // Don't throw - notification failure shouldn't block backup/restore
    }
  },

  /**
   * Kiểm tra notification type có được bật không
   */
  isNotificationEnabled(
    prefs: any,
    type: NotificationType,
  ): boolean {
    switch (type) {
      case "backup_success":
        return prefs.notifyOnBackupSuccess;
      case "backup_failure":
        return prefs.notifyOnBackupFailure;
      case "restore_success":
        return prefs.notifyOnRestoreSuccess;
      case "restore_failure":
        return prefs.notifyOnRestoreFailure;
      case "schedule_missed":
        return prefs.notifyOnScheduleMissed;
      default:
        return false;
    }
  },

  // ============================================
  // Email Templates
  // ============================================

  renderBackupSuccessTemplate(data: EmailTemplateData): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">✅ Backup Successful</h1>
          </div>

          <!-- Content -->
          <div style="padding: 24px;">
            <p style="color: #374151; font-size: 16px; margin-bottom: 20px;">
              Your database backup has been completed successfully.
            </p>

            <!-- Details Table -->
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280; width: 40%;">Connection</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.connectionName)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Database Type</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.databaseType)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Database Name</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.databaseName)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Backup Type</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.backupType)}</td>
              </tr>
              ${data.filename ? `
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Filename</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.filename)}</td>
              </tr>
              ` : ''}
              ${data.fileSize ? `
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">File Size</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.fileSize)}</td>
              </tr>
              ` : ''}
              ${data.duration ? `
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Duration</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.duration)}</td>
              </tr>
              ` : ''}
              <tr>
                <td style="padding: 12px; color: #6b7280;">Completed At</td>
                <td style="padding: 12px; color: #111827; font-weight: 500;">${escapeHtml(data.completedAt || new Date().toLocaleString())}</td>
              </tr>
            </table>
          </div>

          <!-- Footer -->
          <div style="background: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              InfraHub - Automated Database Backup
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  renderBackupFailureTemplate(data: EmailTemplateData): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">❌ Backup Failed</h1>
          </div>

          <!-- Content -->
          <div style="padding: 24px;">
            <p style="color: #374151; font-size: 16px; margin-bottom: 20px;">
              Your database backup has failed. Please check the error details below.
            </p>

            <!-- Details Table -->
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280; width: 40%;">Connection</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.connectionName)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Database Type</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.databaseType)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Database Name</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.databaseName)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Backup Type</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.backupType)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; color: #6b7280;">Failed At</td>
                <td style="padding: 12px; color: #111827; font-weight: 500;">${escapeHtml(data.failedAt || new Date().toLocaleString())}</td>
              </tr>
            </table>

            <!-- Error Message -->
            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 16px; margin-bottom: 20px;">
              <h3 style="color: #dc2626; margin: 0 0 8px 0; font-size: 14px;">Error Details</h3>
              <p style="color: #991b1b; margin: 0; font-family: monospace; font-size: 13px; white-space: pre-wrap; word-break: break-word;">
${escapeHtml(data.errorMessage || 'No error message available')}
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              InfraHub - Automated Database Backup
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  renderRestoreSuccessTemplate(data: EmailTemplateData): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">✅ Restore Successful</h1>
          </div>

          <!-- Content -->
          <div style="padding: 24px;">
            <p style="color: #374151; font-size: 16px; margin-bottom: 20px;">
              Your database has been restored successfully.
            </p>

            <!-- Details Table -->
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280; width: 40%;">Connection</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.connectionName)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Database Type</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.databaseType)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Database Name</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.databaseName)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; color: #6b7280;">Completed At</td>
                <td style="padding: 12px; color: #111827; font-weight: 500;">${escapeHtml(data.completedAt || new Date().toLocaleString())}</td>
              </tr>
            </table>
          </div>

          <!-- Footer -->
          <div style="background: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              InfraHub - Automated Database Backup
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  renderScheduleMissedTemplate(data: { scheduleName: string; scheduledAt: Date; delayMinutes: number }): string {
    const at = data.scheduledAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="font-family: Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">⏰ Lịch chạy bị lỡ</h1>
          </div>
          <div style="padding: 24px; color: #374151; font-size: 15px; line-height: 1.6;">
            <p style="margin-top: 0;">Lịch <b>${escapeHtml(data.scheduleName)}</b> đến giờ chạy lúc <b>${escapeHtml(at)}</b> nhưng bị trễ <b>${data.delayMinutes} phút</b> — thường do backend ngừng hoạt động hoặc quá tải vào thời điểm đó.</p>
            <p>Hệ thống đang <b>chạy bù ngay</b>. Kết quả lượt chạy bù sẽ được gửi theo thông báo sao lưu thành công/thất bại như bình thường.</p>
            <p style="margin-bottom: 0; color: #6b7280; font-size: 13px;">Nếu nhận email này thường xuyên, kiểm tra thời gian hoạt động của máy chủ InfraHub.</p>
          </div>
          <div style="background: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">InfraHub - Automated Database Backup</p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  renderRestoreFailureTemplate(data: EmailTemplateData): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">⚠️ Restore Failed</h1>
          </div>

          <!-- Content -->
          <div style="padding: 24px;">
            <p style="color: #374151; font-size: 16px; margin-bottom: 20px;">
              Your database restore has failed. Please check the error details below.
            </p>

            <!-- Details Table -->
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280; width: 40%;">Connection</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.connectionName)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Database Type</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.databaseType)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Database Name</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-weight: 500;">${escapeHtml(data.databaseName)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; color: #6b7280;">Failed At</td>
                <td style="padding: 12px; color: #111827; font-weight: 500;">${escapeHtml(data.failedAt || new Date().toLocaleString())}</td>
              </tr>
            </table>

            <!-- Error Message -->
            <div style="background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 16px; margin-bottom: 20px;">
              <h3 style="color: #d97706; margin: 0 0 8px 0; font-size: 14px;">Error Details</h3>
              <p style="color: #92400e; margin: 0; font-family: monospace; font-size: 13px; white-space: pre-wrap; word-break: break-word;">
${escapeHtml(data.errorMessage || 'No error message available')}
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              InfraHub - Automated Database Backup
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  },
};

export default notificationService;
