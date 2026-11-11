import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';

interface FileSyncRunAttributes {
  id: string;
  scheduleId?: string | null;
  destinationId?: string | null;
  jobId?: string | null;
  status: 'running' | 'completed' | 'failed' | 'partial';
  startedAt: Date;
  completedAt?: Date | null;
  totalFiles: number;
  successFiles: number;
  failedFiles: number;
  duration?: number;
  logs?: string | null;
  errors?: string | null;
  companyId?: string | null;
  createdBy?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

type FileSyncRunCreationAttributes = Optional<
  FileSyncRunAttributes,
  'id' | 'scheduleId' | 'destinationId' | 'jobId' | 'completedAt' | 'totalFiles' | 'successFiles' | 'failedFiles' | 'duration' | 'logs' | 'errors' | 'companyId' | 'createdBy' | 'createdAt' | 'updatedAt'
>;

class FileSyncRun extends Model<FileSyncRunAttributes, FileSyncRunCreationAttributes>
  implements FileSyncRunAttributes {
  declare id: string;
  declare scheduleId: string | null;
  declare destinationId: string | null;
  declare jobId: string | null;
  declare status: 'running' | 'completed' | 'failed' | 'partial';
  declare startedAt: Date;
  declare completedAt: Date | null;
  declare totalFiles: number;
  declare successFiles: number;
  declare failedFiles: number;
  declare duration: number;
  declare logs: string | null;
  declare errors: string | null;
  declare companyId: string | null;
  declare createdBy: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

FileSyncRun.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    // Cột của kiến trúc cũ (filesync_schedules / filesync_destinations, đã bỏ 2026-10-21) — giữ để không mất lịch sử
    scheduleId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    destinationId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    jobId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'filesync_jobs',
        key: 'id',
      },
    },
    status: {
      type: DataTypes.ENUM('running', 'completed', 'failed', 'partial'),
      defaultValue: 'running',
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    totalFiles: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    successFiles: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    failedFiles: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    duration: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    logs: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    errors: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'companies',
        key: 'id',
      },
    },
  },
  {
    sequelize,
    modelName: 'FileSyncRun',
    tableName: 'filesync_runs',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['destination_id'] },
      { fields: ['job_id'] },
      { fields: ['schedule_id'] },
      { fields: ['company_id'] },
      { fields: ['status'] },
      { fields: ['started_at'] },
    ],
  }
);

export default FileSyncRun;
