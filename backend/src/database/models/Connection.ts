import { DataTypes, Model } from 'sequelize';
import sequelize from '../config';
import { DatabaseType, ConnectionStatus } from '../../types/connection.types';

/**
 * Connection Model
 * Lưu trữ thông tin kết nối database
 */
class Connection extends Model {
  declare id: string;
  declare name: string;
  declare type: DatabaseType;
  declare host: string;
  declare port: number;
  declare username: string;
  declare passwordEncrypted: string;
  declare encryptionIv: string;
  declare encryptionTag: string;
  declare databaseName: string;
  declare status: ConnectionStatus;
  declare lastPingAt: Date | null;
  declare lastPingMs: number | null;
  declare errorMessage: string | null;
  declare createdBy: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Connection.init(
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
    type: {
      type: DataTypes.ENUM('postgresql', 'mysql', 'mongodb', 'mssql'),
      allowNull: false,
    },
    host: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    port: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5432,
    },
    username: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    passwordEncrypted: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    encryptionIv: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    encryptionTag: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    databaseName: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('connected', 'error', 'disconnected', 'testing'),
      allowNull: false,
      defaultValue: 'disconnected',
    },
    lastPingAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastPingMs: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    errorMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    retentionDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30,
      validate: { min: 1, max: 365 },
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
  },
  {
    sequelize,
    modelName: 'Connection',
    tableName: 'connections',
    timestamps: true,
    indexes: [
      { fields: ['created_by'] },
      { fields: ['type'] },
      { fields: ['status'] },
    ],
  }
);

export default Connection;
