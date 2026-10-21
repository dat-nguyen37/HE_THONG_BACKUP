import Joi from "joi";

// ============================================
// Email Config (SMTP) Validators
// ============================================

export const createEmailConfigSchema = Joi.object({
  smtpHost: Joi.string().min(1).max(255).required(),
  smtpPort: Joi.number().integer().min(1).max(65535).default(587),
  smtpSecure: Joi.boolean().default(false),
  smtpUser: Joi.string().email().required(),
  smtpPassword: Joi.string().min(1).max(255).required(),
  smtpFromEmail: Joi.string().email().required(),
  smtpFromName: Joi.string().min(1).max(255).default("InfraHub"),
});

export const updateEmailConfigSchema = Joi.object({
  smtpHost: Joi.string().min(1).max(255),
  smtpPort: Joi.number().integer().min(1).max(65535),
  smtpSecure: Joi.boolean(),
  smtpUser: Joi.string().email(),
  smtpPassword: Joi.string().allow('', null).optional(),
  smtpFromEmail: Joi.string().email(),
  smtpFromName: Joi.string().min(1).max(255),
  isActive: Joi.boolean(),
}).min(1);

// ============================================
// Email Recipient Validators
// ============================================

export const createEmailRecipientSchema = Joi.object({
  email: Joi.string().email().required(),
  name: Joi.string().min(1).max(255).allow(null, ""),
  notifyOnBackupSuccess: Joi.boolean().default(true),
  notifyOnBackupFailure: Joi.boolean().default(true),
  notifyOnRestoreSuccess: Joi.boolean().default(true),
  notifyOnRestoreFailure: Joi.boolean().default(true),
});

export const updateEmailRecipientSchema = Joi.object({
  email: Joi.string().email(),
  name: Joi.string().min(1).max(255).allow(null, ""),
  notifyOnBackupSuccess: Joi.boolean(),
  notifyOnBackupFailure: Joi.boolean(),
  notifyOnRestoreSuccess: Joi.boolean(),
  notifyOnRestoreFailure: Joi.boolean(),
  isActive: Joi.boolean(),
}).min(1);

// ============================================
// Notification Preference Validators
// ============================================

export const updateNotificationPreferenceSchema = Joi.object({
  notifyOnBackupSuccess: Joi.boolean(),
  notifyOnBackupFailure: Joi.boolean(),
  notifyOnRestoreSuccess: Joi.boolean(),
  notifyOnRestoreFailure: Joi.boolean(),
  notifyOnScheduleMissed: Joi.boolean(),
  maxEmailsPerHour: Joi.number().integer().min(1).max(100),
  missingBackupDays: Joi.number().integer().min(0).max(365),
  storageWarningPercent: Joi.number().integer().min(0).max(100),
}).min(1);

// ============================================
// Test Email Validator
// ============================================

export const testEmailSchema = Joi.object({
  recipientEmail: Joi.string().email().required(),
});
