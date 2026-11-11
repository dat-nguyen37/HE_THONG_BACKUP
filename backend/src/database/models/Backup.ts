import { DataTypes, Model } from 'sequelize';
import sequelize from '../config';
import Connection from './Connection';
import { BackupType, BackupStatus, DatabaseType } from '../../modules/backup/types/backup.types';

/**
 * Backup Model
 * Lưu trữ thông tin backup jobs
 */
class Backup extends Model {
  declare id: string;
  declare connectionId: string;
  declare connectionName: string;
  declare connectionType: DatabaseType;
  declare type: BackupType;
  declare status: BackupStatus;
  declare progress: number;

  declare filename: string | null;
  declare filePath: string | null;
  declare fileSize: number | null;
  declare compressedSize: number | null;
  declare checksum: string | null;

  declare dumpStartedAt: Date | null;
  declare dumpCompletedAt: Date | null;

  declare startedAt: Date;
  declare completedAt: Date | null;
  declare durationMs: number | null;

  declare errorMessage: string | null;
  declare errorStack: string | null;

  declare companyId: string | null;
  declare createdBy: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Backup.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    connectionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    connectionName: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    connectionType: {
      type: DataTypes.ENUM('postgresql', 'mysql', 'mongodb', 'redis', 'mssql'),
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM('manual', 'scheduled'),
      allowNull: false,
      defaultValue: 'manual',
    },
    status: {
      type: DataTypes.ENUM('pending', 'dumping', 'compressing', 'uploading', 'completed', 'failed', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending',
    },
    progress: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    filename: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    filePath: {
      type: DataTypes.STRING(1000),
      allowNull: true,
    },
    fileSize: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    compressedSize: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    checksum: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    dumpStartedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    dumpCompletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    durationMs: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    errorMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    errorStack: {
      type: DataTypes.TEXT,
      allowNull: true,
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
    modelName: 'Backup',
    tableName: 'backups',
    timestamps: true,
    indexes: [
      { fields: ['connection_id'] },
      { fields: ['created_by'] },
      { fields: ['company_id'] },
      { fields: ['status'] },
      { fields: ['type'] },
      { fields: ['created_at'] },
    ],
  }
);

// Association
Backup.belongsTo(Connection, { foreignKey: 'connectionId', as: 'connection' });

export default Backup;
