/**
 * File Types
 * TypeScript interfaces cho file management module
 */

export type DatabaseType = 'postgresql' | 'mysql' | 'mongodb' | 'redis';

export interface BackupFile {
  id: string;
  filename: string;
  connectionId: string;
  connectionName: string;
  connectionType: DatabaseType;
  status: string;
  fileSize: number | null;
  compressedSize: number | null;
  filePath: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface FileDetail extends BackupFile {
  durationMs: number | null;
  errorMessage: string | null;
  type: string;
  s3Key?: string;
  s3Bucket?: string;
  checksum?: string | null;
}

export interface StorageStats {
  totalBackups: number;
  totalOriginalSize: number;
  totalCompressedSize: number;
  optimizedPercent: number;
  byConnection: ConnectionStorage[];
  capacityGB: number;
  usedPercent: number;
  /** false khi MinIO không phản hồi — số dung lượng khi đó không đáng tin */
  minioAvailable: boolean;
}

export interface ConnectionStorage {
  connectionId: string;
  connectionName: string;
  connectionType: DatabaseType;
  totalBackups: number;
  totalOriginalSize: number;
  totalCompressedSize: number;
}

export interface FileListQuery {
  page?: number;
  limit?: number;
  search?: string;
  connectionId?: string;
  sortBy?: 'createdAt' | 'fileSize' | 'filename';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedFiles {
  files: BackupFile[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
