import Connection from "../../../database/models/Connection";
import {
  CreateConnectionDTO,
  UpdateConnectionDTO,
  Connection as ConnectionType,
  ConnectionStatus,
} from "../../connection/types/connection.types";

/**
 * Connection Repository
 * Database operations cho connections
 */
const connectionRepository = {
  async findAll(userId: string): Promise<Connection[]> {
    return Connection.findAll({
      where: { createdBy: userId },
      order: [["createdAt", "DESC"]],
    });
  },

  async findById(id: string, userId: string): Promise<Connection | null> {
    return Connection.findOne({
      where: { id, createdBy: userId },
    });
  },

  async findByName(name: string, userId: string): Promise<Connection | null> {
    return Connection.findOne({
      where: { name, createdBy: userId },
    });
  },

  async findByHostPortDb(
    host: string,
    port: number,
    databaseName: string,
    userId: string,
  ): Promise<Connection | null> {
    return Connection.findOne({
      where: { host, port, databaseName, createdBy: userId },
    });
  },

  async create(
    data: CreateConnectionDTO & {
      passwordEncrypted: string;
      encryptionIv: string;
      encryptionTag: string;
      createdBy: string;
    },
  ): Promise<Connection> {
    return Connection.create(data);
  },

  async update(
    id: string,
    userId: string,
    data: Partial<
      UpdateConnectionDTO & {
        passwordEncrypted?: string;
        encryptionIv?: string;
        encryptionTag?: string;
        status?: ConnectionStatus;
        lastPingAt?: Date | null;
        lastPingMs?: number | null;
        sizeBytes?: number | null;
        sizeCheckedAt?: Date | null;
        errorMessage?: string | null;
      }
    >,
  ): Promise<Connection | null> {
    const connection = await this.findById(id, userId);
    if (!connection) return null;
    await connection.update(data);
    return connection;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const deleted = await Connection.destroy({
      where: { id, createdBy: userId },
    });
    return deleted > 0;
  },

  async count(userId: string): Promise<number> {
    return Connection.count({
      where: { createdBy: userId },
    });
  },

  async getStatusCounts(
    userId: string,
  ): Promise<{ connected: number; error: number; disconnected: number }> {
    const connections = await Connection.findAll({
      where: { createdBy: userId },
      attributes: ["status"],
    });

    return connections.reduce(
      (acc, conn) => {
        acc[conn.status as keyof typeof acc] =
          (acc[conn.status as keyof typeof acc] || 0) + 1;
        return acc;
      },
      { connected: 0, error: 0, disconnected: 0 },
    );
  },
};

export default connectionRepository;
