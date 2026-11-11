import { DataTypes, Model } from "sequelize";
import sequelize from "../config";
import Connection from "./Connection";
import { RestoreStatus } from "../../modules/restore/types/restore.types";

/**
 * Restore Model
 * Lưu trữ thông tin restore jobs
 */
class Restore extends Model {
  declare id: string;
  declare backupId: string;
  declare backupFilename: string;
  declare sourceConnectionId: string;
  declare sourceConnectionName: string;
  declare targetConnectionId: string;
  declare targetConnectionName: string;
  declare targetDatabaseName: string;
  declare safetySnapshotId: string | null;
  declare safetySnapshotCreated: boolean;
  declare status: RestoreStatus;
  declare progress: number;
  declare currentStage: string | null;
  declare startedAt: Date | null;
  declare completedAt: Date | null;
  declare durationMs: number | null;
  declare errorMessage: string | null;
  declare companyId: string | null;
  declare createdBy: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Restore.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    backupId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    backupFilename: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    sourceConnectionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    sourceConnectionName: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    targetConnectionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    targetConnectionName: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    targetDatabaseName: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    safetySnapshotId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    safetySnapshotCreated: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    status: {
      type: DataTypes.ENUM(
        "pending",
        "downloading",
        "creating_safety_snapshot",
        "restoring",
        "completed",
        "failed",
        "cancelled",
      ),
      allowNull: false,
      defaultValue: "pending",
    },
    progress: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0, max: 100 },
    },
    currentStage: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    durationMs: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    errorMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "companies",
        key: "id",
      },
    },
  },
  {
    sequelize,
    modelName: "Restore",
    tableName: "restores",
    timestamps: true,
    indexes: [
      { fields: ["backup_id"] },
      { fields: ["target_connection_id"] },
      { fields: ["status"] },
      { fields: ["created_by"] },
      { fields: ["company_id"] },
      { fields: ["created_at"] },
    ],
  },
);

Restore.belongsTo(Connection, {
  foreignKey: "targetConnectionId",
  as: "targetConnection",
});

export default Restore;
