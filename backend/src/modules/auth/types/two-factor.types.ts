/**
 * Two-Factor Authentication Types
 */

export interface TwoFactorSetupResponse {
  qrCodeUrl: string;
  secret: string; // Plain text, show once to user
  backupCodes: string[]; // Plain text, show once to user
}

export interface TwoFactorStatus {
  isEnabled: boolean;
  enabledAt: Date | null;
  lastUsedAt: Date | null;
  backupCodesRemaining: number;
}

export interface VerifyTwoFactorDTO {
  code: string;
}

export interface DisableTwoFactorDTO {
  password: string;
  code: string;
}

export interface LoginTwoFactorDTO {
  tempToken: string;
  code: string;
}

export interface TwoFactorConfigResponse {
  id: string;
  userId: string;
  isEnabled: boolean;
  enabledAt: Date | null;
  lastUsedAt: Date | null;
  backupCodesRemaining: number;
  createdAt: Date;
  updatedAt: Date;
}
