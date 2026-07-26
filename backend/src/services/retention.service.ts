import RetentionConfig from "../database/models/RetentionConfig";
import Connection from "../database/models/Connection";
import Backup from "../database/models/Backup";
import { Op } from "sequelize";
import { NotFoundError, ConflictError, AppError } from "../types/auth.types";
import {
  CreateRetentionDTO,
  UpdateRetentionDTO,
  RetentionConfig as RetentionConfigType,
} from "../types/retention.types";

/**
 * Retention Service
 * Quản lý cấu hình tự động xóa file backup
 */
const retentionService = {
  async getAll(userId: string): Promise<RetentionConfigType[]> {
    const configs = await RetentionConfig.findAll({
      where: { createdBy: userId },
      include: [
        {
          model: Connection,
          as: "connection",
          attributes: ["name", "type", "databaseName"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });
    return configs.map(this.toResponse);
  },

  async getById(id: string, userId: string): Promise<RetentionConfigType> {
    const config = await RetentionConfig.findOne({
      where: { id, createdBy: userId },
      include: [
        {
          model: Connection,
          as: "connection",
          attributes: ["name", "type", "databaseName"],
        },
      ],
    });
    if (!config) throw new NotFoundError("Retention config not found");
    return this.toResponse(config);
  },

  async create(
    dto: CreateRetentionDTO,
    userId: string,
  ): Promise<RetentionConfigType> {
    // Validate connection exists
    const conn = await Connection.findOne({
      where: { id: dto.connectionId, createdBy: userId },
    });
    if (!conn) throw new NotFoundError("Connection not found");

    // Check duplicate
    const existing = await RetentionConfig.findOne({
      where: {
        connectionId: dto.connectionId,
        createdBy: userId,
        name: dto.name,
      },
    });
    if (existing)
      throw new ConflictError(
        "Retention config with this name already exists for this connection",
      );

    const config = await RetentionConfig.create({
      connectionId: dto.connectionId,
      name: dto.name,
      retentionDays: dto.retentionDays,
      fileTypes: dto.fileTypes || ["*"],
      isActive: dto.isActive !== false ? true : false,
      createdBy: userId,
    } as any);

    return this.toResponse(config);
  },

  async update(
    id: string,
    dto: UpdateRetentionDTO,
    userId: string,
  ): Promise<RetentionConfigType> {
    const config = await RetentionConfig.findOne({
      where: { id, createdBy: userId },
    });
    if (!config) throw new NotFoundError("Retention config not found");

    await config.update(dto);
    return this.toResponse(config);
  },

  async toggle(id: string, userId: string): Promise<RetentionConfigType> {
    const config = await RetentionConfig.findOne({
      where: { id, createdBy: userId },
    });
    if (!config) throw new NotFoundError("Retention config not found");

    await config.update({ isActive: !config.isActive });
    return this.toResponse(config);
  },

  async delete(id: string, userId: string): Promise<void> {
    const config = await RetentionConfig.findOne({
      where: { id, createdBy: userId },
    });
    if (!config) throw new NotFoundError("Retention config not found");
    await config.destroy();
  },

  /**
   * Execute all active retention policies
   */
  async executeRetention(
    userId: string,
  ): Promise<
    { configName: string; connectionName: string; deletedCount: number }[]
  > {
    const configs = await RetentionConfig.findAll({
      where: { createdBy: userId, isActive: true },
      include: [
        { model: Connection, as: "connection", attributes: ["name", "type"] },
      ],
    });

    const results = [];

    for (const config of configs) {
      const retentionDays = (config as any).retentionDays;
      const fileTypes = (config as any).fileTypes || ["*"];
      const connectionId = (config as any).connectionId;
      const connectionName = (config as any).connection?.name || "Unknown";

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      // Build where clause
      const where: any = {
        connectionId,
        createdBy: userId,
        status: "completed",
        createdAt: { [Op.lt]: cutoffDate },
      };

      // Filter by file types if not wildcard
      if (!fileTypes.includes("*")) {
        where.filename = {
          [Op.or]: fileTypes.map((ext: any) => ({ [Op.iLike]: `%.${ext}` })),
        };
      }

      const oldBackups = await Backup.findAll({ where });
      let deletedCount = 0;

      for (const backup of oldBackups) {
        try {
          // Delete from MinIO
          if (
            (backup as any).filePath &&
            (backup as any).filePath.startsWith("minio:")
          ) {
            const { deleteMinIOFile } = require("../config/minio");
            const key = (backup as any).filePath.replace("minio:", "");
            await deleteMinIOFile(key);
          }
          await backup.destroy();
          deletedCount++;
        } catch (error) {
          console.error(`Failed to delete backup ${backup.id}:`, error);
        }
      }

      // Update last run info
      await (config as any).update({
        lastRunAt: new Date(),
        lastDeletedCount: deletedCount,
      });

      if (deletedCount > 0) {
        results.push({
          configName: (config as any).name,
          connectionName,
          deletedCount,
        });
      }
    }

    return results;
  },

  toResponse(config: any): RetentionConfigType {
    return {
      id: config.id,
      connectionId: config.connectionId,
      connectionName: config.connection?.name,
      connectionType: config.connection?.type,
      name: config.name,
      retentionDays: config.retentionDays,
      fileTypes: config.fileTypes || ["*"],
      isActive: config.isActive,
      lastRunAt: config.lastRunAt,
      lastDeletedCount: config.lastDeletedCount,
      createdBy: config.createdBy,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  },
};

export default retentionService;
