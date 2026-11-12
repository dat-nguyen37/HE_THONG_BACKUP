import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';

interface FileSyncJobAttributes {
  id: string;
  name: string;
  sourceId: string;
  sourcePath: string;
  destId: string;
  destPath: string;
  fileTypes: string[];
  deleteAfterSync: boolean;
  createDestDir: boolean;
  conflictStrategy: 'skip' | 'overwrite' | 'rename' | 'overwrite_changed';
  isActive: boolean;
  lastRunAt: Date | null;
  lastStatus: string | null;
  lastLogs: string[];
  companyId?: string | null;
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

type FileSyncJobCreationAttributes = Optional<
  FileSyncJobAttributes,
  'id' | 'deleteAfterSync' | 'createDestDir' | 'conflictStrategy' | 'isActive' | 'lastRunAt' | 'lastStatus' | 'lastLogs' | 'companyId' | 'createdAt' | 'updatedAt'
>;

class FileSyncJob extends Model<FileSyncJobAttributes, FileSyncJobCreationAttributes>
  implements FileSyncJobAttributes {
  declare id: string;
  declare name: string;
  declare sourceId: string;
  declare sourcePath: string;
  declare destId: string;
  declare destPath: string;
  declare fileTypes: string[];
  declare deleteAfterSync: boolean;
  declare createDestDir: boolean;
  declare conflictStrategy: 'skip' | 'overwrite' | 'rename' | 'overwrite_changed';
  declare isActive: boolean;
  declare lastRunAt: Date | null;
  declare lastStatus: string | null;
  declare lastLogs: string[];
  declare companyId: string | null;
  declare createdBy: string;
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
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    sourceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'filesync_sources',
        key: 'id',
      },
    },
    sourcePath: {
      type: DataTypes.STRING(1000),
      allowNull: false,
      defaultValue: '/',
    },
    destId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'filesync_sources',
        key: 'id',
      },
    },
    destPath: {
      type: DataTypes.STRING(1000),
      allowNull: false,
      defaultValue: '/',
    },
    fileTypes: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: false,
      defaultValue: ['*'],
    },
    deleteAfterSync: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    createDestDir: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    conflictStrategy: {
      type: DataTypes.ENUM('skip', 'overwrite', 'rename', 'overwrite_changed'),
      defaultValue: 'skip',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    lastRunAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastStatus: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    lastLogs: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      allowNull: true,
      defaultValue: [],
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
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
    modelName: 'FileSyncJob',
    tableName: 'filesync_jobs',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['created_by'] },
      { fields: ['company_id'] },
      { fields: ['source_id'] },
      { fields: ['dest_id'] },
      { fields: ['is_active'] },
    ],
  }
);

export default FileSyncJob;
