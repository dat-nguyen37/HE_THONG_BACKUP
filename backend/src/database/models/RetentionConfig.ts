import { DataTypes, Model } from 'sequelize';
import sequelize from '../config';
import Connection from './Connection';

/**
 * RetentionConfig Model
 * Cấu hình tự động xóa file backup theo thời gian
 */
class RetentionConfig extends Model {
  declare id: string;
  declare connectionId: string;
  declare name: string;
  declare retentionDays: number;
  declare fileTypes: string[];
  declare isActive: boolean;
  declare lastRunAt: Date | null;
  declare lastDeletedCount: number;
  declare companyId: string | null;
  declare createdBy: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

RetentionConfig.init(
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
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    retentionDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30,
      validate: { min: 1, max: 365 },
    },
    fileTypes: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      allowNull: false,
      defaultValue: ['*'],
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
    lastDeletedCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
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
    modelName: 'RetentionConfig',
    tableName: 'retention_configs',
    timestamps: true,
    indexes: [
      { fields: ['connection_id'] },
      { fields: ['created_by'] },
      { fields: ['company_id'] },
      { fields: ['is_active'] },
    ],
  }
);

RetentionConfig.belongsTo(Connection, { foreignKey: 'connectionId', as: 'connection' });

export default RetentionConfig;
