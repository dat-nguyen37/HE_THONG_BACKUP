import { DataTypes, Model, Optional } from "sequelize";
import sequelize from "../config";

/**
 * NotificationPreference Model
 * Lưu trữ tùy chọn thông báo toàn cục của user
 */
interface NotificationPreferenceAttributes {
  id: string;
  notifyOnBackupSuccess: boolean;
  notifyOnBackupFailure: boolean;
  notifyOnRestoreSuccess: boolean;
  notifyOnRestoreFailure: boolean;
  notifyOnScheduleMissed: boolean;
  maxEmailsPerHour: number;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

interface NotificationPreferenceCreationAttributes
  extends Optional<
    NotificationPreferenceAttributes,
    | "id"
    | "notifyOnBackupSuccess"
    | "notifyOnBackupFailure"
    | "notifyOnRestoreSuccess"
    | "notifyOnRestoreFailure"
    | "notifyOnScheduleMissed"
    | "maxEmailsPerHour"
    | "createdAt"
    | "updatedAt"
  > {}

class NotificationPreference
  extends Model<
    NotificationPreferenceAttributes,
    NotificationPreferenceCreationAttributes
  >
  implements NotificationPreferenceAttributes
{
  declare id: string;
  declare notifyOnBackupSuccess: boolean;
  declare notifyOnBackupFailure: boolean;
  declare notifyOnRestoreSuccess: boolean;
  declare notifyOnRestoreFailure: boolean;
  declare notifyOnScheduleMissed: boolean;
  declare maxEmailsPerHour: number;
  declare createdBy: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

NotificationPreference.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    notifyOnBackupSuccess: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    notifyOnBackupFailure: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    notifyOnRestoreSuccess: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    notifyOnRestoreFailure: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    notifyOnScheduleMissed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    maxEmailsPerHour: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 10,
      validate: { min: 1, max: 100 },
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: "users",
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
    modelName: "NotificationPreference",
    tableName: "notification_preferences",
    timestamps: true,
    indexes: [
      { fields: ["created_by"], unique: true },
    ],
  },
);

export default NotificationPreference;
