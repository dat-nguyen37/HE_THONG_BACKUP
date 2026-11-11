import { DataTypes, Model } from 'sequelize';
import sequelize from '../config';
import Connection from './Connection';

/**
 * BackupSchedule Model
 * Lưu trữ lịch backup tự động
 */
class BackupSchedule extends Model {
  declare id: string;
  declare connectionId: string | null;
  declare filesyncJobId: string | null;
  declare type: 'db' | 'file';
  declare name: string;
  declare cronExpression: string;
  declare timezone: string;
  declare isActive: boolean;
  declare lastRunAt: Date | null;
  declare lastRunStatus: string | null;
  declare nextRunAt: Date | null;
  declare consecutiveFailures: number;
  /** Số lần đã tự thử lại cho lần chạy đang lỗi (0 = không trong vòng thử lại) */
  declare retryAttempt: number;
  declare lastErrorMessage: string | null;
  declare companyId: string | null;
  declare createdBy: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

BackupSchedule.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    connectionId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    filesyncJobId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'filesync_jobs',
        key: 'id',
      },
    },
    type: {
      type: DataTypes.ENUM('db', 'file'),
      allowNull: false,
      defaultValue: 'db',
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    cronExpression: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    timezone: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: 'Asia/Ho_Chi_Minh',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    lastRunAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastRunStatus: {
      type: DataTypes.ENUM('completed', 'failed', 'skipped'),
      allowNull: true,
    },
    nextRunAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    consecutiveFailures: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    retryAttempt: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    lastErrorMessage: {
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
    modelName: 'BackupSchedule',
    tableName: 'backup_schedules',
    timestamps: true,
    indexes: [
      { fields: ['connection_id'] },
      { fields: ['created_by'] },
      { fields: ['company_id'] },
      { fields: ['is_active'] },
      { fields: ['next_run_at'] },
    ],
  }
);

// Association
BackupSchedule.belongsTo(Connection, { foreignKey: 'connectionId', as: 'connection' });

export default BackupSchedule;
