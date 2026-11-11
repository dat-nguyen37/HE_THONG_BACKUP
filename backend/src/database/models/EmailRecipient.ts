import { DataTypes, Model, Optional } from "sequelize";
import sequelize from "../config";

/**
 * EmailRecipient Model
 * Lưu trữ danh sách người nhận email thông báo
 */
interface EmailRecipientAttributes {
  id: string;
  email: string;
  name: string | null;
  notifyOnBackupSuccess: boolean;
  notifyOnBackupFailure: boolean;
  notifyOnRestoreSuccess: boolean;
  notifyOnRestoreFailure: boolean;
  isActive: boolean;
  isVerified: boolean;
  verifiedAt: Date | null;
  companyId: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

interface EmailRecipientCreationAttributes
  extends Optional<
    EmailRecipientAttributes,
    | "id"
    | "name"
    | "notifyOnBackupSuccess"
    | "notifyOnBackupFailure"
    | "notifyOnRestoreSuccess"
    | "notifyOnRestoreFailure"
    | "isActive"
    | "isVerified"
    | "verifiedAt"
    | "companyId"
    | "createdAt"
    | "updatedAt"
  > {}

class EmailRecipient
  extends Model<EmailRecipientAttributes, EmailRecipientCreationAttributes>
  implements EmailRecipientAttributes
{
  declare id: string;
  declare email: string;
  declare name: string | null;
  declare notifyOnBackupSuccess: boolean;
  declare notifyOnBackupFailure: boolean;
  declare notifyOnRestoreSuccess: boolean;
  declare notifyOnRestoreFailure: boolean;
  declare isActive: boolean;
  declare isVerified: boolean;
  declare verifiedAt: Date | null;
  declare companyId: string | null;
  declare createdBy: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

EmailRecipient.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        isEmail: true,
      },
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: true,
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
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    verifiedAt: {
      type: DataTypes.DATE,
      allowNull: true,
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
    modelName: "EmailRecipient",
    tableName: "email_recipients",
    timestamps: true,
    indexes: [
      { fields: ["created_by"] },
      { fields: ["company_id"] },
      { fields: ["email"] },
      { fields: ["is_active"] },
      {
        unique: true,
        fields: ["created_by", "email"],
        name: "unique_email_per_user",
      },
    ],
  },
);

export default EmailRecipient;
