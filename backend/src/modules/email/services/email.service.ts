import nodemailer from "nodemailer";
import EmailConfig from "../../../database/models/EmailConfig";
import encryptionService from "../../connection/services/encryption.service";
import { SendEmailOptions, EmailConfig as EmailConfigType } from "../types/email.types";

/**
 * Email Service
 * Gửi email qua SMTP sử dụng nodemailer
 */
const emailService = {
  transporter: null as nodemailer.Transporter | null,

  /**
   * Tạo transporter từ SMTP config
   */
  createTransporter(config: EmailConfigType): nodemailer.Transporter {
    return nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      auth: {
        user: config.smtpUser,
        pass: config.smtpPassword,
      },
    });
  },

  /**
   * Gửi email với SMTP config đã cho
   */
  async sendEmail(
    options: SendEmailOptions,
    smtpConfig: EmailConfigType & { smtpPassword?: string },
  ): Promise<boolean> {
    try {
      const transporter = this.createTransporter(smtpConfig);

      await transporter.sendMail({
        from: `"${smtpConfig.smtpFromName}" <${smtpConfig.smtpFromEmail}>`,
        to: Array.isArray(options.to) ? options.to.join(", ") : options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });

      console.log(`✅ Email sent to: ${options.to}`);
      return true;
    } catch (error: any) {
      console.error(`❌ Failed to send email to ${options.to}:`, error.message);
      return false;
    }
  },

  /**
   * Gửi email test và cập nhật trạng thái
   */
  async sendTestEmail(
    userId: string,
    recipientEmail: string,
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Get SMTP config
      const config = await EmailConfig.findOne({
        where: { createdBy: userId },
      });

      if (!config) {
        return {
          success: false,
          message: "SMTP configuration not found. Please configure SMTP first.",
        };
      }

      if (!config.isActive) {
        return {
          success: false,
          message: "SMTP configuration is disabled.",
        };
      }

      // Decrypt password
      console.log('📧 SMTP Config:', {
        host: config.smtpHost,
        port: config.smtpPort,
        secure: config.smtpSecure,
        user: config.smtpUser,
        hasIv: !!(config as any).encryptionIv,
        hasTag: !!(config as any).encryptionTag,
      });

      const password = encryptionService.decrypt(
        config.smtpPasswordEncrypted,
        (config as any).encryptionIv || "",
        (config as any).encryptionTag || "",
      );

      console.log('📧 Decrypted password length:', password.length);

      // Create transporter
      const transporter = nodemailer.createTransport({
        host: config.smtpHost,
        port: config.smtpPort,
        secure: config.smtpSecure,
        auth: {
          user: config.smtpUser,
          pass: password,
        },
      });

      // Send test email
      await transporter.sendMail({
        from: `"${config.smtpFromName}" <${config.smtpFromEmail}>`,
        to: recipientEmail,
        subject: "✅ InfraHub - Test Email",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #22c55e;">✅ Email Configuration Test</h2>
            <p>This is a test email from <strong>InfraHub</strong>.</p>
            <p>If you received this email, your SMTP configuration is working correctly.</p>
            <hr style="border: 1px solid #e5e7eb; margin: 20px 0;">
            <p style="color: #6b7280; font-size: 12px;">
              Sent at: ${new Date().toISOString()}<br>
              SMTP Server: ${config.smtpHost}:${config.smtpPort}
            </p>
          </div>
        `,
      });

      // Update config status
      await config.update({
        lastTestedAt: new Date(),
        lastTestStatus: "success",
        lastTestError: null,
      });

      return {
        success: true,
        message: "Test email sent successfully!",
      };
    } catch (error: any) {
      console.error("❌ Test email failed:", error.message);

      // Update config status
      const config = await EmailConfig.findOne({
        where: { createdBy: userId },
      });

      if (config) {
        await config.update({
          lastTestedAt: new Date(),
          lastTestStatus: "failed",
          lastTestError: error.message,
        });
      }

      return {
        success: false,
        message: `Failed to send test email: ${error.message}`,
      };
    }
  },
};

export default emailService;
