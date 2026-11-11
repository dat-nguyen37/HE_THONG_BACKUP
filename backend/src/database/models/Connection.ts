import { DataTypes, Model, Optional } from "sequelize";
import sequelize from "../config";
import { DatabaseType, ConnectionStatus } from "../../modules/connection/types/connection.types";

/**
 * Connection Model
 * Lưu trữ thông tin kết nối database
 */
interface ConnectionAttributes {
  id: string;
  name: string;
  type: DatabaseType;
  host: string;
  port: number;
  username: string;
  passwordEncrypted: string;
  encryptionIv: string;
  encryptionTag: string;
  databaseName: string;
  uri: string | null;
  status: ConnectionStatus;
  lastPingAt: Date | null;
  lastPingMs: number | null;
  sizeBytes: number | null;
  sizeCheckedAt: Date | null;
  errorMessage: string | null;
  retentionDays: number;
  companyId: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
interface ConnectionCreationAttributes extends Optional<
  ConnectionAttributes,
  | "id"
  | "port"
  | "status"
  | "lastPingAt"
  | "lastPingMs"
  | "sizeBytes"
  | "sizeCheckedAt"
  | "errorMessage"
  | "retentionDays"
  | "companyId"
  | "createdAt"
  | "updatedAt"
> {}
class Connection
  extends Model<ConnectionAttributes, ConnectionCreationAttributes>
  implements ConnectionAttributes
{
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
  declare uri: string | null;
  declare status: ConnectionStatus;
  declare lastPingAt: Date | null;
  declare lastPingMs: number | null;
  /** Dung lượng CSDL đọc được ở lần kiểm tra kết nối thành công gần nhất */
  declare sizeBytes: number | null;
  declare sizeCheckedAt: Date | null;
  declare errorMessage: string | null;
  declare retentionDays: number;
  declare companyId: string | null;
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
      type: DataTypes.ENUM("postgresql", "mysql", "mongodb", "mssql"),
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
    uri: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("connected", "error", "disconnected", "testing"),
      allowNull: false,
      defaultValue: "disconnected",
    },
    lastPingAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastPingMs: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    sizeBytes: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    sizeCheckedAt: {
      type: DataTypes.DATE,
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
        model: "users",
        key: "id",
      },
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "companies",
        key: "id",
      },
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: "Connection",
    tableName: "connections",
    timestamps: true,
    indexes: [
      { fields: ["created_by"] },
      { fields: ["company_id"] },
      { fields: ["type"] },
      { fields: ["status"] },
    ],
  },
);

export default Connection;
