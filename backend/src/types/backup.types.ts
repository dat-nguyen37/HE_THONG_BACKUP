/**
 * Backup Types
 * TypeScript interfaces cho backup module
 */

export type BackupType = 'manual' | 'scheduled';
export type BackupStatus = 'pending' | 'dumping' | 'compressing' | 'uploading' | 'completed' | 'failed' | 'cancelled';
export type DatabaseType = 'postgresql' | 'mysql' | 'mongodb' | 'mssql';

export interface Backup {
  id: string;
  connectionId: string;
  connectionName: string;
  connectionType: DatabaseType;
  type: BackupType;
  status: BackupStatus;
  progress: number; // 0-100

  // File info
  filename: string | null;
  filePath: string | null;
  fileSize: number | null; // bytes
  compressedSize: number | null;
  checksum: string | null; // SHA256

  // Dump info
  dumpStartedAt: Date | null;
  dumpCompletedAt: Date | null;

  // Overall
  startedAt: Date;
  completedAt: Date | null;
  durationMs: number | null;

  // Error
  errorMessage: string | null;
  errorStack: string | null;

  // Metadata
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBackupDTO {
  connectionId: string;
}

export interface BackupResponse {
  id: string;
  connectionId: string;
  connectionName: string;
  connectionType: DatabaseType;
  type: BackupType;
  status: BackupStatus;
  progress: number;
  filename: string | null;
  fileSize: number | null;
  compressedSize: number | null;
  checksum: string | null;
  startedAt: Date;
  completedAt: Date | null;
  durationMs: number | null;
  errorMessage: string | null;
  createdBy: string;
  createdAt: Date;
}

export interface BackupProgress {
  backupId: string;
  status: BackupStatus;
  progress: number;
  currentStage: string;
  elapsedMs: number;
  estimatedRemainingMs: number | null;
  dumpSize: number | null;
  totalSize: number | null;
}

export interface BackupResult {
  success: boolean;
  backupId: string;
  filename: string | null;
  fileSize: number | null;
  compressedSize: number | null;
  durationMs: number | null;
  errorMessage?: string;
}

export interface BackupStats {
  totalBackups: number;
  successfulBackups: number;
  failedBackups: number;
  totalSizeBytes: number;
  lastBackupAt: Date | null;
}
