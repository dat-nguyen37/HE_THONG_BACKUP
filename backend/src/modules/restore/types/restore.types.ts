/**
 * Restore Types
 * TypeScript interfaces cho restore module
 */

export type RestoreStatus = 'pending' | 'downloading' | 'creating_safety_snapshot' | 'restoring' | 'completed' | 'failed' | 'cancelled';
export type RestoreStage = 'downloading' | 'creating_safety_snapshot' | 'restoring';
export type LogLevel = 'info' | 'warning' | 'error' | 'debug';

export interface Restore {
  id: string;
  backupId: string;
  backupFilename: string;
  sourceConnectionId: string;
  sourceConnectionName: string;
  targetConnectionId: string;
  targetConnectionName: string;
  targetDatabaseName: string;
  safetySnapshotId: string | null;
  safetySnapshotCreated: boolean;
  status: RestoreStatus;
  progress: number;
  currentStage: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  durationMs: number | null;
  errorMessage: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RestoreLog {
  id: string;
  restoreId: string;
  level: LogLevel;
  stage: string;
  message: string;
  details: any | null;
  createdAt: Date;
}

export interface CreateRestoreDTO {
  backupId: string;
  targetConnectionId: string;
  targetDatabaseName: string;
  confirmDatabaseName: string;
}

export interface RestoreProgress {
  restoreId: string;
  status: RestoreStatus;
  progress: number;
  currentStage: string | null;
  elapsedMs: number;
  estimatedRemainingMs: number | null;
}

export interface RestoreHistoryEntry {
  id: string;
  backupFilename: string;
  sourceConnectionName: string;
  targetConnectionName: string;
  targetDatabaseName: string;
  status: RestoreStatus;
  startedAt: Date | null;
  completedAt: Date | null;
  durationMs: number | null;
  errorMessage: string | null;
  createdAt: Date;
}
