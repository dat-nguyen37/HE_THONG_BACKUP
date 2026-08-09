/**
 * Two-Factor Authentication API Service
 */

import { request } from './api'

// Types
export interface TwoFactorSetupResponse {
  qrCodeUrl: string
  secret: string
  backupCodes: string[]
}

export interface TwoFactorStatus {
  isEnabled: boolean
  enabledAt: string | null
  lastUsedAt: string | null
  backupCodesRemaining: number
}

// API Functions
export const twoFactorApi = {
  /** POST /api/auth/2fa/setup - Setup 2FA */
  setup: async () => {
    const res = await request<{ success: boolean; data: TwoFactorSetupResponse }>('/auth/2fa/setup', {
      method: 'POST',
    })
    return res.data
  },

  /** POST /api/auth/2fa/verify - Verify and enable 2FA */
  verify: async (code: string) => {
    const res = await request<{ success: boolean; data: TwoFactorStatus; message: string }>('/auth/2fa/verify', {
      method: 'POST',
      body: { code },
    })
    return res.data
  },

  /** DELETE /api/auth/2fa/disable - Disable 2FA */
  disable: async (password: string, code: string) => {
    const res = await request<{ success: boolean; message: string }>('/auth/2fa/disable', {
      method: 'DELETE',
      body: { password, code },
    })
    return res
  },

  /** GET /api/auth/2fa/status - Get 2FA status */
  getStatus: async () => {
    const res = await request<{ success: boolean; data: TwoFactorStatus }>('/auth/2fa/status', {
      method: 'GET',
    })
    return res.data
  },

  /** POST /api/auth/2fa/backup-codes/regenerate - Regenerate backup codes */
  regenerateBackupCodes: async () => {
    const res = await request<{ success: boolean; data: { backupCodes: string[] }; message: string }>('/auth/2fa/backup-codes/regenerate', {
      method: 'POST',
    })
    return res.data
  },

  /** POST /api/auth/login/2fa - Verify 2FA during login */
  loginVerify: async (tempToken: string, code: string) => {
    const res = await request<{ success: boolean; data: any }>('/auth/login/2fa', {
      method: 'POST',
      body: { tempToken, code },
    })
    return res.data
  },
}
