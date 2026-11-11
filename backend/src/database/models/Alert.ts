import { DataTypes, Model, Optional } from "sequelize";
import sequelize from "../config";

/**
 * Alert Model
 * Lưu trữ cảnh báo hệ thống
 */
interface AlertAttributes {
  id: string;
  userId: string;
  type: string;
  severity: string;
  title: string;
  message: string;
  connectionId: string | null;
  backupId: string | null;
  restoreId: string | null;
  isRead: boolean;
  isDismissed: boolean;
  companyId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface AlertCreationAttributes
  extends Optional<
    AlertAttributes,
    | "id"
    | "connectionId"
    | "backupId"
    | "restoreId"
    | "isRead"
    | "isDismissed"
    | "companyId"
    | "createdAt"
    | "updatedAt"
  > {}

class Alert
  extends Model<AlertAttributes, AlertCreationAttributes>
  implements AlertAttributes
{
  declare id: string;
  declare userId: string;
  declare type: string;
  declare severity: string;
  declare title: string;
  declare message: string;
  declare connectionId: string | null;
  declare backupId: string | null;
  declare restoreId: string | null;
  declare isRead: boolean;
  declare isDismissed: boolean;
  declare companyId: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Alert.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
    },
    type: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    severity: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "info",
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    connectionId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    backupId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    restoreId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    isDismissed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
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
    modelName: "Alert",
    tableName: "alerts",
    timestamps: true,
    indexes: [
      { fields: ["user_id"] },
      { fields: ["company_id"] },
      { fields: ["type"] },
      { fields: ["is_read"] },
      { fields: ["is_dismissed"] },
      { fields: ["created_at"] },
    ],
  }
);

export default Alert;
