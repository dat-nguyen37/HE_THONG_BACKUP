import { DataTypes, Model, Optional } from "sequelize";
import sequelize from "../config";

/**
 * EmailConfig Model
 * Lưu trữ cấu hình SMTP để gửi email thông báo
 */
interface EmailConfigAttributes {
  id: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPasswordEncrypted: string;
  encryptionIv: string;
  encryptionTag: string;
  smtpFromEmail: string;
  smtpFromName: string;
  isActive: boolean;
  lastTestedAt: Date | null;
  lastTestStatus: string | null;
  lastTestError: string | null;
  companyId: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

interface EmailConfigCreationAttributes
  extends Optional<
    EmailConfigAttributes,
    | "id"
    | "smtpSecure"
    | "smtpFromName"
    | "isActive"
    | "lastTestedAt"
    | "lastTestStatus"
    | "lastTestError"
    | "companyId"
    | "createdAt"
    | "updatedAt"
  > {}

class EmailConfig
  extends Model<EmailConfigAttributes, EmailConfigCreationAttributes>
  implements EmailConfigAttributes
{
  declare id: string;
  declare smtpHost: string;
  declare smtpPort: number;
  declare smtpSecure: boolean;
  declare smtpUser: string;
  declare smtpPasswordEncrypted: string;
  declare encryptionIv: string;
  declare encryptionTag: string;
  declare smtpFromEmail: string;
  declare smtpFromName: string;
  declare isActive: boolean;
  declare lastTestedAt: Date | null;
  declare lastTestStatus: string | null;
  declare lastTestError: string | null;
  declare companyId: string | null;
  declare createdBy: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

EmailConfig.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    smtpHost: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    smtpPort: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 587,
    },
    smtpSecure: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    smtpUser: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    smtpPasswordEncrypted: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    encryptionIv: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    encryptionTag: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    smtpFromEmail: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    smtpFromName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: "InfraHub",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    lastTestedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastTestStatus: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    lastTestError: {
      type: DataTypes.TEXT,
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
    modelName: "EmailConfig",
    tableName: "email_configs",
    timestamps: true,
    indexes: [
      { fields: ["created_by"] },
      { fields: ["company_id"] },
      { fields: ["is_active"] },
    ],
  },
);

export default EmailConfig;
