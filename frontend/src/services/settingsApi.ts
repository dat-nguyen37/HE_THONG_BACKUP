/**
 * Settings API Service
 * API calls cho email notification settings
 */

import { request } from './api'

// ============================================
// Types
// ============================================

export interface EmailConfig {
  id: string
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  smtpUser: string
  smtpFromEmail: string
  smtpFromName: string
  isActive: boolean
  lastTestedAt: string | null
  lastTestStatus: string | null
  lastTestError: string | null
  createdAt: string
  updatedAt: string
}

export interface EmailRecipient {
  id: string
  email: string
  name: string | null
  notifyOnBackupSuccess: boolean
  notifyOnBackupFailure: boolean
  notifyOnRestoreSuccess: boolean
  notifyOnRestoreFailure: boolean
  isActive: boolean
  isVerified: boolean
  verifiedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NotificationPreference {
  id: string
  notifyOnBackupSuccess: boolean
  notifyOnBackupFailure: boolean
  notifyOnRestoreSuccess: boolean
  notifyOnRestoreFailure: boolean
  notifyOnScheduleMissed: boolean
  maxEmailsPerHour: number
  /** Cảnh báo CSDL không có bản sao lưu thành công trong N ngày (0 = tắt) */
  missingBackupDays: number
  /** Cảnh báo khi kho dùng quá N% (0 = tắt) */
  storageWarningPercent: number
  createdAt: string
  updatedAt: string
}

// ============================================
// API Functions
// ============================================

export const settingsApi = {
  // ============================================
  // Email Config (SMTP)
  // ============================================

  getEmailConfig: async () => {
    const res = await request<{ success: boolean; data: EmailConfig | null }>('/settings/email', { method: 'GET' })
    return res.data
  },

  updateEmailConfig: async (data: {
    smtpHost: string
    smtpPort?: number
    smtpSecure?: boolean
    smtpUser: string
    smtpPassword?: string
    smtpFromEmail: string
    smtpFromName?: string
  }) => {
    const res = await request<{ success: boolean; data: EmailConfig; message: string }>('/settings/email', {
      method: 'PUT',
      body: data,
    })
    return res.data
  },

  deleteEmailConfig: async () => {
    const res = await request<{ success: boolean; message: string }>('/settings/email', { method: 'DELETE' })
    return res
  },

  testEmail: async (recipientEmail: string) => {
    const res = await request<{ success: boolean; message: string }>('/settings/email/test', {
      method: 'POST',
      body: { recipientEmail },
    })
    return res
  },

  // ============================================
  // Email Recipients
  // ============================================

  getRecipients: async () => {
    const res = await request<{ success: boolean; data: EmailRecipient[] }>('/settings/recipients', { method: 'GET' })
    return res.data
  },

  getRecipientById: async (id: string) => {
    const res = await request<{ success: boolean; data: EmailRecipient }>(`/settings/recipients/${id}`, { method: 'GET' })
    return res.data
  },

  createRecipient: async (data: {
    email: string
    name?: string
    notifyOnBackupSuccess?: boolean
    notifyOnBackupFailure?: boolean
    notifyOnRestoreSuccess?: boolean
    notifyOnRestoreFailure?: boolean
  }) => {
    const res = await request<{ success: boolean; data: EmailRecipient; message: string }>('/settings/recipients', {
      method: 'POST',
      body: data,
    })
    return res.data
  },

  updateRecipient: async (id: string, data: {
    email?: string
    name?: string
    notifyOnBackupSuccess?: boolean
    notifyOnBackupFailure?: boolean
    notifyOnRestoreSuccess?: boolean
    notifyOnRestoreFailure?: boolean
    isActive?: boolean
  }) => {
    const res = await request<{ success: boolean; data: EmailRecipient; message: string }>(`/settings/recipients/${id}`, {
      method: 'PUT',
      body: data,
    })
    return res.data
  },

  toggleRecipient: async (id: string) => {
    const res = await request<{ success: boolean; data: EmailRecipient; message: string }>(`/settings/recipients/${id}/toggle`, {
      method: 'PATCH',
    })
    return res.data
  },

  deleteRecipient: async (id: string) => {
    const res = await request<{ success: boolean; message: string }>(`/settings/recipients/${id}`, { method: 'DELETE' })
    return res
  },

  // ============================================
  // Notification Preferences
  // ============================================

  getNotificationPreferences: async () => {
    const res = await request<{ success: boolean; data: NotificationPreference }>('/settings/notifications', { method: 'GET' })
    return res.data
  },

  updateNotificationPreferences: async (data: {
    notifyOnBackupSuccess?: boolean
    notifyOnBackupFailure?: boolean
    notifyOnRestoreSuccess?: boolean
    notifyOnRestoreFailure?: boolean
    notifyOnScheduleMissed?: boolean
    maxEmailsPerHour?: number
    missingBackupDays?: number
    storageWarningPercent?: number
  }) => {
    const res = await request<{ success: boolean; data: NotificationPreference; message: string }>('/settings/notifications', {
      method: 'PUT',
      body: data,
    })
    return res.data
  },
}
