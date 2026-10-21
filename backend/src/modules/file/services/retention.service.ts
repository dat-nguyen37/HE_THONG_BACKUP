import retentionRepository from "../repositories/retention.repository";
import { deleteMinIOFile } from "../../../config/minio";
import { NotFoundError, ConflictError } from "../../auth/types/auth.types";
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
  async getAll(userId: string, page = 1, limit = 10) {
    const { count, rows } = await retentionRepository.findPageByUser(userId, limit, (page - 1) * limit);
    return {
      items: rows.map((r) => this.toResponse(r)) as RetentionConfigType[],
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    };
  },

  async getById(id: string, userId: string): Promise<RetentionConfigType> {
    const config = await retentionRepository.findById(id);
    if (!config || config.createdBy !== userId) {
      throw new NotFoundError("Retention config not found");
    }
    return this.toResponse(config);
  },

  async create(
    dto: CreateRetentionDTO,
    userId: string,
  ): Promise<RetentionConfigType> {
    const existing = await retentionRepository.findByConnectionAndUser(
      dto.connectionId,
      userId
    );

    if (existing && existing.name === dto.name) {
      throw new ConflictError(
        "Retention config with this name already exists for this connection",
      );
    }

    const config = await retentionRepository.create({
      connectionId: dto.connectionId,
      name: dto.name,
      retentionDays: dto.retentionDays,
      fileTypes: dto.fileTypes || ["*"],
      isActive: dto.isActive !== false ? true : false,
      createdBy: userId,
    });

    return this.toResponse(config);
  },

  async update(
    id: string,
    dto: UpdateRetentionDTO,
    userId: string,
  ): Promise<RetentionConfigType> {
    const config = await retentionRepository.findById(id);
    if (!config || config.createdBy !== userId) {
      throw new NotFoundError("Retention config not found");
    }

    await retentionRepository.update(config, dto);
    return this.toResponse(config);
  },

  async toggle(id: string, userId: string): Promise<RetentionConfigType> {
    const config = await retentionRepository.findById(id);
    if (!config || config.createdBy !== userId) {
      throw new NotFoundError("Retention config not found");
    }

    await retentionRepository.toggleActive(config);
    return this.toResponse(config);
  },

  async delete(id: string, userId: string): Promise<void> {
    const config = await retentionRepository.findById(id);
    if (!config || config.createdBy !== userId) {
      throw new NotFoundError("Retention config not found");
    }
    await retentionRepository.delete(config);
  },

  async executeRetention(
    userId: string,
  ): Promise<
    { configName: string; connectionName: string; deletedCount: number }[]
  > {
    const configs = await retentionRepository.findAllByUser(userId);
    const activeConfigs = configs.filter((c: any) => c.isActive);
    const results = [];

    for (const config of activeConfigs) {
      const retentionDays = (config as any).retentionDays;
      const fileTypes = (config as any).fileTypes || ["*"];
      const connectionId = (config as any).connectionId;
      const connectionName = (config as any).connection?.name || "Unknown";

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      const oldBackups = await retentionRepository.findOldBackups(
        connectionId,
        userId,
        cutoffDate,
        fileTypes
      );

      let deletedCount = 0;
      for (const backup of oldBackups) {
        try {
          if ((backup as any).filePath && (backup as any).filePath.startsWith("minio:")) {
            const key = (backup as any).filePath.replace("minio:", "");
            await deleteMinIOFile(key);
          }
          await retentionRepository.deleteFile(backup);
          deletedCount++;
        } catch (error) {
          console.error(`Failed to delete backup ${backup.id}:`, error);
        }
      }

      await retentionRepository.update(config, {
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
