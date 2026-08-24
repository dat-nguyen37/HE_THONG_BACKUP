export interface RetentionConfig {
  id: string;
  connectionId: string;
  connectionName?: string;
  connectionType?: string;
  name: string;
  retentionDays: number;
  fileTypes: string[];
  isActive: boolean;
  lastRunAt: Date | null;
  lastDeletedCount: number;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateRetentionDTO {
  connectionId: string;
  name: string;
  retentionDays: number;
  fileTypes?: string[];
  isActive?: boolean;
}

export interface UpdateRetentionDTO {
  name?: string;
  retentionDays?: number;
  fileTypes?: string[];
  isActive?: boolean;
}
