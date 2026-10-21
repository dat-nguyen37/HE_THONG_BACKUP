/**
 * Email Types
 * TypeScript interfaces cho email notification module
 */

// ============================================
// Email Config (SMTP Settings)
// ============================================

export interface EmailConfig {
  id: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassword?: string; // Only returned on create/update, never stored plain
  smtpFromEmail: string;
  smtpFromName: string;
  isActive: boolean;
  lastTestedAt: Date | null;
  lastTestStatus: string | null;
  lastTestError: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEmailConfigDTO {
  smtpHost: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  smtpUser: string;
  smtpPassword: string;
  smtpFromEmail: string;
  smtpFromName?: string;
}

export interface UpdateEmailConfigDTO {
  smtpHost?: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPassword?: string;
  smtpFromEmail?: string;
  smtpFromName?: string;
  isActive?: boolean;
}

// ============================================
// Email Recipient
// ============================================

export interface EmailRecipient {
  id: string;
  email: string;
  name: string | null;
  notifyOnBackupSuccess: boolean;
  notifyOnBackupFailure: boolean;
  notifyOnRestoreSuccess: boolean;
  notifyOnRestoreFailure: boolean;
  isActive: boolean;
  isVerified: boolean;
  verifiedAt: Date | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEmailRecipientDTO {
  email: string;
  name?: string;
  notifyOnBackupSuccess?: boolean;
  notifyOnBackupFailure?: boolean;
  notifyOnRestoreSuccess?: boolean;
  notifyOnRestoreFailure?: boolean;
}

export interface UpdateEmailRecipientDTO {
  email?: string;
  name?: string;
  notifyOnBackupSuccess?: boolean;
  notifyOnBackupFailure?: boolean;
  notifyOnRestoreSuccess?: boolean;
  notifyOnRestoreFailure?: boolean;
  isActive?: boolean;
}

// ============================================
// Notification Preference
// ============================================

export interface NotificationPreference {
  id: string;
  notifyOnBackupSuccess: boolean;
  notifyOnBackupFailure: boolean;
  notifyOnRestoreSuccess: boolean;
  notifyOnRestoreFailure: boolean;
  notifyOnScheduleMissed: boolean;
  maxEmailsPerHour: number;
  missingBackupDays: number;
  storageWarningPercent: number;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateNotificationPreferenceDTO {
  notifyOnBackupSuccess?: boolean;
  notifyOnBackupFailure?: boolean;
  notifyOnRestoreSuccess?: boolean;
  notifyOnRestoreFailure?: boolean;
  notifyOnScheduleMissed?: boolean;
  maxEmailsPerHour?: number;
  missingBackupDays?: number;
  storageWarningPercent?: number;
}

// ============================================
// Email Send Options
// ============================================

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export interface EmailTemplateData {
  connectionName: string;
  databaseType: string;
  databaseName: string;
  backupType: "manual" | "scheduled";
  filename?: string;
  fileSize?: string;
  duration?: string;
  completedAt?: string;
  errorMessage?: string;
  failedAt?: string;
}

// ============================================
// Notification Types
// ============================================

export type NotificationType =
  | "backup_success"
  | "backup_failure"
  | "restore_success"
  | "restore_failure"
  | "schedule_missed";

// ============================================
// API Response Types
// ============================================

export interface TestEmailResult {
  success: boolean;
  message: string;
  testedAt: Date;
}
