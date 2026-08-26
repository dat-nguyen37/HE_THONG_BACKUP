import { Op, fn, col } from 'sequelize';
import Backup from '../../../database/models/Backup';
import Connection from '../../../database/models/Connection';

/**
 * File Repository
 * Database operations cho Backup (files) và Connection
 */
const fileRepository = {
  // ── Connection ──────────────────────────────────────────────────────────

  async findUserConnections(userId: string): Promise<any[]> {
    return Connection.findAll({
      where: { createdBy: userId },
      attributes: ['id', 'name', 'type', 'databaseName', 'retentionDays'],
      order: [['name', 'ASC']],
    });
  },

  async findUserConnectionsWithPagination(
    userId: string,
    limit: number,
    offset: number
  ): Promise<{ count: number; rows: any[] }> {
    return Connection.findAndCountAll({
      where: { createdBy: userId },
      attributes: ['id', 'name', 'type', 'databaseName'],
      order: [['name', 'ASC']],
      limit,
      offset,
    });
  },

  // ── Backup (Files) ─────────────────────────────────────────────────────

  async findFilesByConnection(
    userId: string,
    connectionId: string,
    limit: number,
    offset: number
  ): Promise<{ count: number; rows: any[] }> {
    return Backup.findAndCountAll({
      where: { createdBy: userId, connectionId, status: 'completed' },
      attributes: ['id', 'filename', 'fileSize', 'compressedSize', 'filePath', 'createdAt'],
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });
  },

  async findFilesByConnectionAll(
    userId: string,
    connectionId: string
  ): Promise<any[]> {
    return Backup.findAll({
      where: { createdBy: userId, connectionId, status: 'completed' },
      attributes: ['id', 'filename', 'fileSize', 'compressedSize', 'filePath', 'createdAt'],
      order: [['createdAt', 'DESC']],
    });
  },

  async findFileById(id: string, userId: string): Promise<any | null> {
    return Backup.findOne({
      where: { id, createdBy: userId },
      include: [
        { model: Connection, as: 'connection', attributes: ['name', 'type'] },
      ],
    });
  },

  async findFileWithConnection(id: string, userId: string): Promise<any | null> {
    return Backup.findOne({
      where: { id, createdBy: userId },
      include: [
        { model: Connection, as: 'connection', attributes: ['name', 'type'] },
      ],
    });
  },

  async findOldBackups(
    userId: string,
    connectionId: string,
    cutoffDate: Date
  ): Promise<any[]> {
    return Backup.findAll({
      where: {
        connectionId,
        createdBy: userId,
        status: 'completed',
        createdAt: { [Op.lt]: cutoffDate },
      },
    });
  },

  async deleteFile(backup: any): Promise<void> {
    await backup.destroy();
  },

  async getFileStats(userId: string): Promise<any[]> {
    return Backup.findAll({
      where: { createdBy: userId, status: 'completed' },
      attributes: [
        'connectionId',
        [fn('COUNT', col('id')), 'fileCount'],
        [fn('SUM', col('file_size')), 'totalSize'],
      ],
      group: ['connectionId'],
      raw: true,
    });
  },

  async getTotalStats(userId: string): Promise<any[]> {
    return Backup.findAll({
      where: { createdBy: userId, status: 'completed' },
      attributes: [[fn('COUNT', col('id')), 'totalBackups']],
      raw: true,
    });
  },

  async getStatsByConnection(userId: string): Promise<any[]> {
    return Backup.findAll({
      where: { createdBy: userId, status: 'completed' },
      attributes: [
        'connectionId',
        'connectionName',
        'connectionType',
        [fn('COUNT', col('Backup.id')), 'totalBackups'],
        [fn('SUM', col('file_size')), 'totalOriginalSize'],
        [fn('SUM', col('compressed_size')), 'totalCompressedSize'],
      ],
      group: ['connectionId', 'connectionName', 'connectionType'],
      raw: true,
    });
  },

  async findFilesForList(
    userId: string,
    where: any,
    order: any,
    limit: number,
    offset: number
  ): Promise<{ count: number; rows: any[] }> {
    return Backup.findAndCountAll({
      where,
      include: [
        { model: Connection, as: 'connection', attributes: ['name', 'type'] },
      ],
      order,
      limit,
      offset,
    });
  },
};

export default fileRepository;
