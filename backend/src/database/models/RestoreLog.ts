import { DataTypes, Model } from 'sequelize';
import sequelize from '../config';

/**
 * RestoreLog Model
 * Lưu trữ log chi tiết quá trình restore
 */
class RestoreLog extends Model {
  declare id: string;
  declare restoreId: string;
  declare level: string;
  declare stage: string;
  declare message: string;
  declare details: any | null;
  declare createdAt: Date;
}

RestoreLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    restoreId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    level: {
      type: DataTypes.ENUM('info', 'warning', 'error', 'debug'),
      allowNull: false,
    },
    stage: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    details: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'RestoreLog',
    tableName: 'restore_logs',
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ['restore_id'] },
      { fields: ['created_at'] },
    ],
  }
);

export default RestoreLog;
