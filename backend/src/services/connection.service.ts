import connectionRepository from "../repositories/connection.repository";
import encryptionService from "./encryption.service";
import databaseTester from "./database-tester.service";
import { AppError, NotFoundError, ConflictError } from "../types/auth.types";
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

    // Encrypt password
    const { encrypted, iv, tag } = encryptionService.encrypt(data.password);

    // Create connection
    const connection = await connectionRepository.create({
      ...data,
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
        errorMessage: result.success ? undefined : result.message,
      });
      connection.status = result.success ? "connected" : "error";
      connection.lastPingAt = new Date();
      connection.lastPingMs = result.latencyMs || null;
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

    // Re-encrypt password if changed
    let updateData: any = { ...data };
    if (data.password) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.password);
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

    await connectionRepository.delete(id, userId);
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
    });

    // Update status
    await connectionRepository.update(id, userId, {
      status: result.success ? "connected" : "error",
      lastPingAt: new Date(),
      lastPingMs: result.latencyMs ?? undefined,
      errorMessage: result.success ? undefined : result.message,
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
      status: connection.status,
      lastPingAt: connection.lastPingAt,
      lastPingMs: connection.lastPingMs,
      errorMessage: connection.errorMessage,
      createdBy: connection.createdBy,
      createdAt: connection.createdAt,
      updatedAt: connection.updatedAt,
    };
  },
};

export default connectionService;
