import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';

interface FileSyncRunFileAttributes {
  id: string;
  jobId: string;
  sourceId: string;
  fileName: string;
  fileSize: number;
  sourcePath: string;
  destPath: string;
  status: 'pending' | 'transferring' | 'completed' | 'failed';
  errorMessage: string | null;
  retryCount: number;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

type FileSyncRunFileCreationAttributes = Optional<
  FileSyncRunFileAttributes,
  'id' | 'errorMessage' | 'retryCount' | 'startedAt' | 'completedAt' | 'createdAt' | 'updatedAt'
>;

class FileSyncRunFile extends Model<FileSyncRunFileAttributes, FileSyncRunFileCreationAttributes>
  implements FileSyncRunFileAttributes {
  declare id: string;
  declare jobId: string;
  declare sourceId: string;
  declare fileName: string;
  declare fileSize: number;
  declare sourcePath: string;
  declare destPath: string;
  declare status: 'pending' | 'transferring' | 'completed' | 'failed';
  declare errorMessage: string | null;
  declare retryCount: number;
  declare startedAt: Date | null;
  declare completedAt: Date | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

FileSyncRunFile.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    jobId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'filesync_jobs',
        key: 'id',
      },
    },
    sourceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'filesync_sources',
        key: 'id',
      },
    },
    fileName: {
      type: DataTypes.STRING(1000),
      allowNull: false,
    },
    fileSize: {
      type: DataTypes.BIGINT,
      defaultValue: 0,
    },
    sourcePath: {
      type: DataTypes.STRING(2000),
      allowNull: false,
    },
    destPath: {
      type: DataTypes.STRING(2000),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('pending', 'transferring', 'completed', 'failed'),
      defaultValue: 'pending',
    },
    errorMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    retryCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'FileSyncRunFile',
    tableName: 'filesync_run_files',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['job_id'] },
      { fields: ['source_id'] },
      { fields: ['status'] },
    ],
  }
);

export default FileSyncRunFile;
