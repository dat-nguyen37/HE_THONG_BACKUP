/**
 * Schedule Types
 * TypeScript interfaces cho backup schedule module
 */

export type ScheduleStatus = 'completed' | 'failed' | 'skipped';

export interface BackupSchedule {
  id: string;
  connectionId: string;
  connectionName?: string;
  connectionType?: string;

  // Schedule config
  name: string;
  cronExpression: string;
  timezone: string;

  // Retention
  maxBackups: number;

  // Status
  isActive: boolean;
  lastRunAt: Date | null;
  lastRunStatus: ScheduleStatus | null;
  nextRunAt: Date | null;

  // Error handling
  consecutiveFailures: number;
  lastErrorMessage: string | null;

  // Metadata
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateScheduleDTO {
  connectionId: string;
  name: string;
  cronExpression: string;
  timezone?: string;
  maxBackups?: number;
}

export interface UpdateScheduleDTO {
  name?: string;
  cronExpression?: string;
  timezone?: string;
  maxBackups?: number;
}

export interface ScheduleResponse {
  id: string;
  connectionId: string;
  connectionName: string;
  connectionType: string;
  name: string;
  cronExpression: string;
  timezone: string;
  maxBackups: number;
  isActive: boolean;
  lastRunAt: Date | null;
  lastRunStatus: ScheduleStatus | null;
  nextRunAt: Date | null;
  consecutiveFailures: number;
  lastErrorMessage: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScheduleHistoryEntry {
  backupId: string;
  scheduleName: string;
  status: string;
  startedAt: Date;
  completedAt: Date | null;
  durationMs: number | null;
  fileSize: number | null;
  errorMessage: string | null;
}

export interface CronParseResult {
  valid: boolean;
  nextRun: Date | null;
  description: string;
  error?: string;
}
