import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';

interface FileSyncJobAttributes {
  id: string;
  scheduleId: string | null;
  destinationId: string;
  status: 'running' | 'completed' | 'failed' | 'partial';
  startedAt: Date;
  completedAt: Date | null;
  totalFiles: number;
  successFiles: number;
  failedFiles: number;
  logs: string | null;
  createdBy: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

type FileSyncJobCreationAttributes = Optional<
  FileSyncJobAttributes,
  'id' | 'scheduleId' | 'completedAt' | 'totalFiles' | 'successFiles' | 'failedFiles' | 'createdBy' | 'createdAt' | 'updatedAt'
>;

class FileSyncJob extends Model<FileSyncJobAttributes, FileSyncJobCreationAttributes>
  implements FileSyncJobAttributes {
  declare id: string;
  declare scheduleId: string | null;
  declare destinationId: string;
  declare status: 'running' | 'completed' | 'failed' | 'partial';
  declare startedAt: Date;
  declare completedAt: Date | null;
  declare totalFiles: number;
  declare successFiles: number;
  declare failedFiles: number;
  declare logs: string | null;
  declare createdBy: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

FileSyncJob.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    scheduleId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'filesync_schedules',
        key: 'id',
      },
    },
    destinationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'filesync_destinations',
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
    logs: {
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
  },
  {
    sequelize,
    modelName: 'FileSyncJob',
    tableName: 'filesync_jobs',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['destination_id'] },
      { fields: ['schedule_id'] },
      { fields: ['status'] },
      { fields: ['started_at'] },
    ],
  }
);

export default FileSyncJob;
