import fs from "fs";
import { Op } from "sequelize";
import sequelize from "../../../database/config";
import Connection from "../../../database/models/Connection";
import Backup from "../../../database/models/Backup";
import BackupSchedule from "../../../database/models/BackupSchedule";
import RetentionConfig from "../../../database/models/RetentionConfig";
import Restore from "../../../database/models/Restore";
import RestoreLog from "../../../database/models/RestoreLog";
import Alert from "../../../database/models/Alert";
import { deleteMinIOFile } from "../../../config/minio";
import connectionRepository from "../repositories/connection.repository";
import encryptionService from "../../connection/services/encryption.service";
import databaseTester from "./database-tester.service";
import { stripUriPassword, withUriPassword } from "../../../utils/mongo-uri";
import { AppError, NotFoundError, ConflictError } from "../../auth/types/auth.types";
import {
  CreateConnectionDTO,
  UpdateConnectionDTO,
  ConnectionResponse,
  ConnectionStats,
  ConnectionHealth,
} from "../types/connection.types";

/**
 * Connection Service
 * Business logic cho database connections
 */

const DB_TYPE_PORTS: Record<string, number> = {
  postgresql: 5432,
  mysql: 3306,
  mongodb: 27017,
  redis: 6379,
};

/**
 * Parse MongoDB URI to extract host, username, password, databaseName
 */
function parseMongoUri(uri: string): { host: string; username: string; password: string; databaseName: string } | null {
  try {
    const url = new URL(uri)
    const host = url.hostname
    const databaseName = url.pathname.replace('/', '') || ''
    const username = decodeURIComponent(url.username)
    const password = decodeURIComponent(url.password)
    return { host, username, password, databaseName }
  } catch {
    return null
  }
}

/** Chỉ ghi dung lượng khi đọc được — lần lỗi/thiếu quyền giữ số cũ */
function sizeFields(result: { success: boolean; sizeBytes?: number }) {
  return result.success && result.sizeBytes !== undefined ? { sizeBytes: result.sizeBytes, sizeCheckedAt: new Date() } : {};
}

const connectionService = {
  async getAll(userId: string): Promise<ConnectionResponse[]> {
    const connections = await connectionRepository.findAll(userId);
    return connections.map(this.toResponse);
  },

  async getById(id: string, userId: string): Promise<ConnectionResponse> {
    const connection = await connectionRepository.findById(id, userId);
    if (!connection) {
      throw new NotFoundError("Connection not found");
    }
    return this.toResponse(connection);
  },

  async create(
    data: CreateConnectionDTO,
    userId: string,
  ): Promise<ConnectionResponse> {
    // Check duplicate name
    const existing = await connectionRepository.findByName(data.name, userId);
    if (existing) {
      throw new ConflictError("Connection name already exists");
    }

    // Parse URI if provided (MongoDB Atlas)
    let createData = { ...data };
    if (data.uri && data.type === 'mongodb') {
      const parsed = parseMongoUri(data.uri);
      if (parsed) {
        createData = {
          ...createData,
          host: parsed.host || data.host,
          username: parsed.username || data.username,
          password: parsed.password || data.password,
          databaseName: parsed.databaseName || data.databaseName,
          // Mật khẩu đã tách ra để mã hoá riêng → không lưu trong URI
          uri: stripUriPassword(data.uri) ?? undefined,
        };
      }
    }

    // Encrypt password
    const { encrypted, iv, tag } = encryptionService.encrypt(createData.password);

    // Create connection
    const connection = await connectionRepository.create({
      ...createData,
      passwordEncrypted: encrypted,
      encryptionIv: iv,
      encryptionTag: tag,
      createdBy: userId,
    });

    // Auto-test connection
    try {
      const result = await databaseTester.test(data);
      await connectionRepository.update(connection.id, userId, {
        status: result.success ? "connected" : "error",
        lastPingAt: new Date(),
        lastPingMs: result.latencyMs ?? undefined,
        ...sizeFields(result),
        errorMessage: result.success ? undefined : result.message,
      });
      connection.status = result.success ? "connected" : "error";
      connection.lastPingAt = new Date();
      connection.lastPingMs = result.latencyMs || null;
      Object.assign(connection, sizeFields(result));
      connection.errorMessage = result.success ? null : result.message;
    } catch {
      // Ignore test errors on create
    }

    return this.toResponse(connection);
  },

  async update(
    id: string,
    data: UpdateConnectionDTO,
    userId: string,
  ): Promise<ConnectionResponse> {
    const connection = await connectionRepository.findById(id, userId);
    if (!connection) {
      throw new NotFoundError("Connection not found");
    }

    // Check duplicate name if changed
    if (data.name && data.name !== connection.name) {
      const existing = await connectionRepository.findByName(data.name, userId);
      if (existing) {
        throw new ConflictError("Connection name already exists");
      }
    }

    // Parse URI if provided (MongoDB Atlas)
    let updateData: any = { ...data };
    if (data.uri && data.type === 'mongodb') {
      const parsed = parseMongoUri(data.uri);
      if (parsed) {
        updateData = {
          ...updateData,
          host: parsed.host || data.host,
          username: parsed.username || data.username,
          password: parsed.password || data.password,
          databaseName: parsed.databaseName || data.databaseName,
          // Mật khẩu đã tách ra để mã hoá riêng → không lưu trong URI
          uri: stripUriPassword(data.uri) ?? undefined,
        };
      }
    }

    // Re-encrypt password if changed
    if (updateData.password) {
      const { encrypted, iv, tag } = encryptionService.encrypt(updateData.password);
      updateData = {
        ...updateData,
        passwordEncrypted: encrypted,
        encryptionIv: iv,
        encryptionTag: tag,
      };
      delete updateData.password;
    }

    const updated = await connectionRepository.update(id, userId, updateData);
    return this.toResponse(updated!);
  },

  async delete(id: string, userId: string): Promise<void> {
    const connection = await connectionRepository.findById(id, userId);
    if (!connection) {
      throw new NotFoundError("Connection not found");
    }

    // Lấy danh sách file backup để dọn file vật lý sau khi xoá DB
    const backups = await Backup.findAll({
      where: { connectionId: id },
      attributes: ["id", "filePath"],
    });
    const backupIds = backups.map((b) => b.id);

    await sequelize.transaction(async (transaction) => {
      // 1. Xoá RestoreLog, Alert liên quan và Restore tham chiếu đến connection
      const relatedRestores = await Restore.findAll({
        where: {
          [Op.or]: [{ targetConnectionId: id }, { sourceConnectionId: id }],
        },
        attributes: ["id"],
        transaction,
      });
      const restoreIds = relatedRestores.map((r) => r.id);

      if (restoreIds.length > 0) {
        await RestoreLog.destroy({
          where: { restoreId: { [Op.in]: restoreIds } },
          transaction,
        });
        await Alert.destroy({
          where: { restoreId: { [Op.in]: restoreIds } },
          transaction,
        });
        await Restore.destroy({
          where: { id: { [Op.in]: restoreIds } },
          transaction,
        });
      }

      // 2. Xoá Alert, RetentionConfig và BackupSchedule của connection
      await Alert.destroy({
        where: { connectionId: id },
        transaction,
      });
      await RetentionConfig.destroy({
        where: { connectionId: id },
        transaction,
      });
      await BackupSchedule.destroy({
        where: { connectionId: id },
        transaction,
      });

      // 3. Xoá lịch sử Backup
      if (backupIds.length > 0) {
        await Alert.destroy({
          where: { backupId: { [Op.in]: backupIds } },
          transaction,
        });
        await Backup.destroy({
          where: { id: { [Op.in]: backupIds } },
          transaction,
        });
      }

      // 4. Cuối cùng xoá Connection cha
      await Connection.destroy({
        where: { id, createdBy: userId },
        transaction,
      });
    });

    // 5. Dọn file vật lý (MinIO hoặc local disk) chạy nền sau khi DB đã xoá sạch
    if (backups.length > 0) {
      void (async () => {
        for (const backup of backups) {
          if (!backup.filePath) continue;
          try {
            if (backup.filePath.startsWith("minio:")) {
              await deleteMinIOFile(backup.filePath.replace("minio:", ""));
            } else if (fs.existsSync(backup.filePath)) {
              fs.unlinkSync(backup.filePath);
            }
          } catch (err) {
            console.error(`Không thể xoá file backup vật lý ${backup.filePath}:`, err);
          }
        }
      })();
    }
  },

  async testConnection(
    id: string,
    userId: string,
  ): Promise<{ success: boolean; message: string; latencyMs?: number }> {
    const connection = await connectionRepository.findById(id, userId);
    if (!connection) {
      throw new NotFoundError("Connection not found");
    }

    // Decrypt password
    const password = encryptionService.decrypt(
      connection.passwordEncrypted,
      connection.encryptionIv,
      connection.encryptionTag,
    );

    // Test connection
    const result = await databaseTester.test({
      type: connection.type,
      host: connection.host,
      port: connection.port,
      username: connection.username,
      password,
      databaseName: connection.databaseName,
      uri: withUriPassword(connection.uri, password),
    });

    // Update status
    await connectionRepository.update(id, userId, {
      status: result.success ? "connected" : "error",
      lastPingAt: new Date(),
      lastPingMs: result.latencyMs ?? undefined,
      ...sizeFields(result),
      // Thành công → xoá lỗi cũ (undefined bị Sequelize bỏ qua nên lỗi cũ còn mãi)
      errorMessage: result.success ? (null as any) : result.message,
    });

    return result;
  },

  async testNewConnection(
    data: CreateConnectionDTO,
  ): Promise<{ success: boolean; message: string; latencyMs?: number }> {
    return databaseTester.test(data);
  },

  async getStats(userId: string): Promise<ConnectionStats> {
    const total = await connectionRepository.count(userId);
    const counts = await connectionRepository.getStatusCounts(userId);

    return {
      totalConnections: total,
      connectedCount: counts.connected,
      errorCount: counts.error,
      disconnectedCount: counts.disconnected,
    };
  },

  async getHealth(userId: string): Promise<ConnectionHealth> {
    const stats = await this.getStats(userId);
    const connections = await connectionRepository.findAll(userId);

    const errors = connections
      .filter((c) => c.status === "error")
      .map((c) => c.name);

    return {
      total: stats.totalConnections,
      connected: stats.connectedCount,
      errors,
      uptime:
        stats.totalConnections > 0
          ? Math.round(
              (stats.connectedCount / stats.totalConnections) * 100 * 10,
            ) / 10
          : 100,
      lastSync: "N/A",
    };
  },

  getDefaultPort(type: string): number {
    return DB_TYPE_PORTS[type] || 5432;
  },

  toResponse(connection: any): ConnectionResponse {
    return {
      id: connection.id,
      name: connection.name,
      type: connection.type,
      host: connection.host,
      port: connection.port,
      username: connection.username,
      databaseName: connection.databaseName,
      uri: stripUriPassword(connection.uri),
      status: connection.status,
      lastPingAt: connection.lastPingAt,
      lastPingMs: connection.lastPingMs,
      // BIGINT từ pg là chuỗi
      sizeBytes: connection.sizeBytes === null || connection.sizeBytes === undefined ? null : Number(connection.sizeBytes),
      sizeCheckedAt: connection.sizeCheckedAt ?? null,
      errorMessage: connection.errorMessage,
      createdBy: connection.createdBy,
      createdAt: connection.createdAt,
      updatedAt: connection.updatedAt,
    };
  },
};

export default connectionService;
