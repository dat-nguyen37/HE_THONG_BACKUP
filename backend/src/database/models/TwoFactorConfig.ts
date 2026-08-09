import { DataTypes, Model, Optional } from "sequelize";
import sequelize from "../config";

/**
 * TwoFactorConfig Model
 * Lưu trữ cấu hình 2FA (TOTP) cho user
 */
interface TwoFactorConfigAttributes {
  id: string;
  userId: string;
  secretEncrypted: string;
  encryptionIv: string;
  encryptionTag: string;
  backupCodesHash: string[];
  isEnabled: boolean;
  enabledAt: Date | null;
  lastUsedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface TwoFactorConfigCreationAttributes
  extends Optional<
    TwoFactorConfigAttributes,
    | "id"
    | "backupCodesHash"
    | "isEnabled"
    | "enabledAt"
    | "lastUsedAt"
    | "createdAt"
    | "updatedAt"
  > {}

class TwoFactorConfig
  extends Model<TwoFactorConfigAttributes, TwoFactorConfigCreationAttributes>
  implements TwoFactorConfigAttributes
{
  declare id: string;
  declare userId: string;
  declare secretEncrypted: string;
  declare encryptionIv: string;
  declare encryptionTag: string;
  declare backupCodesHash: string[];
  declare isEnabled: boolean;
  declare enabledAt: Date | null;
  declare lastUsedAt: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

TwoFactorConfig.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: "users",
        key: "id",
      },
    },
    secretEncrypted: {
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
    backupCodesHash: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      allowNull: false,
      defaultValue: [],
    },
    isEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    enabledAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastUsedAt: {
      type: DataTypes.DATE,
      allowNull: true,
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
    modelName: "TwoFactorConfig",
    tableName: "two_factor_configs",
    timestamps: true,
    indexes: [
      { fields: ["user_id"], unique: true },
    ],
  }
);

export default TwoFactorConfig;
