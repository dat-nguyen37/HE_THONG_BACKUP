import { Op, fn, col } from 'sequelize';
import { ListObjectsV2Command, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import Backup from '../database/models/Backup';
import Connection from '../database/models/Connection';
import RetentionConfig from '../database/models/RetentionConfig';
import { NotFoundError } from '../types/auth.types';
import { getMinIODownloadUrl, deleteMinIOFile, BUCKET_NAME, s3Client } from '../config/minio';
import { BackupFile, FileDetail, StorageStats, PaginatedFiles, FileListQuery } from '../types/file.types';

/**
 * File Service
 * Business logic cho file management with MinIO hierarchy
 */
const fileService = {
  /**
   * List directories (connections) with pagination
   */
  async getDirectories(userId: string, page = 1, limit = 10): Promise<{ directories: any[]; total: number; page: number; totalPages: number }> {
    const offset = (page - 1) * limit;

    // Get connections with file counts
    const { count, rows: connections } = await Connection.findAndCountAll({
      where: { createdBy: userId },
      attributes: ['id', 'name', 'type', 'databaseName'],
      order: [['name', 'ASC']],
      limit,
      offset,
    });

    // Get retention configs
    const retentionConfigs = await RetentionConfig.findAll({
      where: { createdBy: userId, isActive: true },
      attributes: ['connectionId', 'retentionDays'],
    });
    const retentionMap = new Map(retentionConfigs.map((r: any) => [r.connectionId, r.retentionDays]));

    // Get file stats for each connection
    const directories = await Promise.all(connections.map(async (conn: any) => {
      const stats = await Backup.findAll({
        where: { createdBy: userId, connectionId: conn.id, status: 'completed' },
        attributes: [
          [fn('COUNT', col('id')), 'fileCount'],
          [fn('SUM', col('file_size')), 'totalSize'],
        ],
        raw: true,
      });

      const fileCount = parseInt((stats[0] as any)?.fileCount) || 0;
      const totalSize = parseInt((stats[0] as any)?.totalSize) || 0;

      return {
        connectionId: conn.id,
        connectionName: conn.name,
        connectionType: conn.type,
        databaseName: conn.databaseName,
        retentionDays: retentionMap.get(conn.id) || 30,
        fileCount,
        totalSize,
      };
    }));

    // Filter out connections with no files
    const filteredDirectories = directories.filter(d => d.fileCount > 0);

    return {
      directories: filteredDirectories,
      total: filteredDirectories.length,
      page,
      totalPages: Math.ceil(filteredDirectories.length / limit),
    };
  },

  /**
   * List files by connection with pagination
   */
  async getFilesByConnection(userId: string, connectionId: string, page = 1, limit = 10): Promise<any> {
    const offset = (page - 1) * limit;

    const { count, rows } = await Backup.findAndCountAll({
      where: { createdBy: userId, connectionId, status: 'completed' },
      attributes: ['id', 'filename', 'fileSize', 'compressedSize', 'filePath', 'createdAt'],
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    return {
      files: rows.map((b: any) => ({
        id: b.id,
        filename: b.filename || 'unknown',
        fileSize: b.fileSize ? parseInt(b.fileSize) : null,
        compressedSize: b.compressedSize ? parseInt(b.compressedSize) : null,
        filePath: b.filePath,
        createdAt: b.createdAt,
      })),
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    };
  },

  /**
   * List files grouped by connection (database type → database name → files)
   */
  async getTree(userId: string): Promise<any[]> {
    const connections = await Connection.findAll({
      where: { createdBy: userId },
      attributes: ['id', 'name', 'type', 'databaseName'],
      order: [['name', 'ASC']],
    });

    // Get retention configs
    const retentionConfigs = await RetentionConfig.findAll({
      where: { createdBy: userId, isActive: true },
      attributes: ['connectionId', 'retentionDays'],
    });
    const retentionMap = new Map(retentionConfigs.map((r: any) => [r.connectionId, r.retentionDays]));

    const tree = await Promise.all(connections.map(async (conn: any) => {
      const backups = await Backup.findAll({
        where: { createdBy: userId, connectionId: conn.id, status: 'completed' },
        attributes: ['id', 'filename', 'fileSize', 'compressedSize', 'filePath', 'createdAt'],
        order: [['createdAt', 'DESC']],
      });

      return {
        connectionId: conn.id,
        connectionName: conn.name,
        connectionType: conn.type,
        databaseName: conn.databaseName,
        retentionDays: retentionMap.get(conn.id) || 30,
        files: backups.map((b: any) => ({
          id: b.id,
          filename: b.filename || 'unknown',
          fileSize: b.fileSize ? parseInt(b.fileSize) : null,
          compressedSize: b.compressedSize ? parseInt(b.compressedSize) : null,
          filePath: b.filePath,
          createdAt: b.createdAt,
        })),
        totalSize: backups.reduce((sum: number, b: any) => sum + (b.fileSize ? parseInt(b.fileSize) : 0), 0),
        fileCount: backups.length,
      };
    }));

    return tree.filter((c: any) => c.fileCount > 0);
  },

  async getAll(userId: string, query: FileListQuery): Promise<PaginatedFiles> {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const offset = (page - 1) * limit;

    const where: any = { createdBy: userId, status: 'completed' };

    if (query.search) {
      where.filename = { [Op.iLike]: `%${query.search}%` };
    }

    if (query.connectionId) {
      where.connectionId = query.connectionId;
    }

    const orderBy = query.sortBy === 'filename'
      ? [['filename', query.sortOrder || 'asc']]
      : query.sortBy === 'fileSize'
        ? [['fileSize', query.sortOrder || 'desc']]
        : [['createdAt', query.sortOrder || 'desc']];

    const { count, rows } = await Backup.findAndCountAll({
      where,
      include: [
        { model: Connection, as: 'connection', attributes: ['name', 'type'] },
      ],
      order: orderBy as any,
      limit,
      offset,
    });

    return {
      files: rows.map(this.toFileResponse),
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    };
  },

  async getById(id: string, userId: string): Promise<FileDetail> {
    const backup = await Backup.findOne({
      where: { id, createdBy: userId },
      include: [
        { model: Connection, as: 'connection', attributes: ['name', 'type'] },
      ],
    });

    if (!backup) {
      throw new NotFoundError('File not found');
    }

    return this.toFileDetailResponse(backup);
  },

  async getDownloadUrl(id: string, userId: string): Promise<{ url: string; filename: string }> {
    const backup = await Backup.findOne({ where: { id, createdBy: userId } });
    if (!backup) {
      throw new NotFoundError('File not found');
    }

    if (backup.filePath && backup.filePath.startsWith('minio:')) {
      const key = backup.filePath.replace('minio:', '');
      const url = await getMinIODownloadUrl(key);
      return { url, filename: backup.filename || 'backup' };
    }

    return { url: `/api/files/${id}/local-download`, filename: backup.filename || 'backup' };
  },

  async delete(id: string, userId: string): Promise<void> {
    const backup = await Backup.findOne({ where: { id, createdBy: userId } });
    if (!backup) {
      throw new NotFoundError('File not found');
    }

    // Delete from MinIO
    if (backup.filePath && backup.filePath.startsWith('minio:')) {
      const key = backup.filePath.replace('minio:', '');
      await deleteMinIOFile(key);
      console.log(`🗑️ Deleted from MinIO: ${key}`);
    }

    // Delete local file if exists
    if (backup.filePath && !backup.filePath.startsWith('minio:')) {
      const fs = require('fs');
      if (fs.existsSync(backup.filePath)) {
        fs.unlinkSync(backup.filePath);
      }
    }

    await backup.destroy();
  },

  /**
   * Delete all files for a connection (used by retention policy)
   */
  async deleteByConnection(connectionId: string, userId: string): Promise<number> {
    const backups = await Backup.findAll({
      where: { connectionId, createdBy: userId, status: 'completed' },
    });

    let deletedCount = 0;
    for (const backup of backups) {
      try {
        if (backup.filePath && backup.filePath.startsWith('minio:')) {
          const key = backup.filePath.replace('minio:', '');
          await deleteMinIOFile(key);
        }
        await backup.destroy();
        deletedCount++;
      } catch (error) {
        console.error(`Failed to delete backup ${backup.id}:`, error);
      }
    }

    return deletedCount;
  },

  /**
   * Apply retention policy: delete files older than retentionDays
   */
  async applyRetention(userId: string): Promise<{ connectionName: string; deletedCount: number }[]> {
    const connections = await Connection.findAll({
      where: { createdBy: userId },
      attributes: ['id', 'name', 'retentionDays'],
    });

    const results = [];

    for (const conn of connections) {
      const retentionDays = (conn as any).retentionDays || 30;
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      const oldBackups = await Backup.findAll({
        where: {
          connectionId: conn.id,
          createdBy: userId,
          status: 'completed',
          createdAt: { [Op.lt]: cutoffDate },
        },
      });

      if (oldBackups.length > 0) {
        let deletedCount = 0;
        for (const backup of oldBackups) {
          try {
            if (backup.filePath && backup.filePath.startsWith('minio:')) {
              const key = backup.filePath.replace('minio:', '');
              await deleteMinIOFile(key);
            }
            await backup.destroy();
            deletedCount++;
          } catch (error) {
            console.error(`Failed to delete backup ${backup.id}:`, error);
          }
        }

        if (deletedCount > 0) {
          results.push({ connectionName: (conn as any).name, deletedCount });
        }
      }
    }

    return results;
  },

  async getStats(userId: string): Promise<StorageStats> {
    let minioTotalSize = 0;

    try {
      let continuationToken: string | undefined;
      do {
        const command = new ListObjectsV2Command({
          Bucket: BUCKET_NAME,
          ContinuationToken: continuationToken,
        });
        const response = await s3Client.send(command);
        if (response.Contents) {
          for (const obj of response.Contents) {
            minioTotalSize += obj.Size || 0;
          }
        }
        continuationToken = response.NextContinuationToken;
      } while (continuationToken);
    } catch (error) {
      console.error('Failed to get MinIO stats:', error);
    }

    const totalStats = await Backup.findAll({
      where: { createdBy: userId, status: 'completed' },
      attributes: [[fn('COUNT', col('id')), 'totalBackups']],
      raw: true,
    });

    const total = totalStats[0] as any;
    const totalBackups = parseInt(total?.totalBackups) || 0;
    const totalOriginalSize = minioTotalSize;
    const totalCompressedSize = minioTotalSize;

    const capacityGB = parseInt(process.env.STORAGE_CAPACITY_GB || '100');
    const usedPercent = minioTotalSize > 0
      ? Math.min(Math.round((minioTotalSize / (capacityGB * 1024 * 1024 * 1024)) * 100), 100)
      : 0;

    const byConnection = await Backup.findAll({
      where: { createdBy: userId, status: 'completed' },
      attributes: [
        'connectionId', 'connectionName', 'connectionType',
        [fn('COUNT', col('Backup.id')), 'totalBackups'],
        [fn('SUM', col('file_size')), 'totalOriginalSize'],
        [fn('SUM', col('compressed_size')), 'totalCompressedSize'],
      ],
      group: ['connectionId', 'connectionName', 'connectionType'],
      raw: true,
    });

    return {
      totalBackups,
      totalOriginalSize,
      totalCompressedSize,
      optimizedPercent: 0,
      capacityGB,
      usedPercent,
      byConnection: byConnection.map((c: any) => ({
        connectionId: c.connectionId,
        connectionName: c.connectionName,
        connectionType: c.connectionType,
        totalBackups: parseInt(c.totalBackups) || 0,
        totalOriginalSize: parseInt(c.totalOriginalSize) || 0,
        totalCompressedSize: parseInt(c.totalCompressedSize) || 0,
      })),
    };
  },

  toFileResponse(backup: any): BackupFile {
    return {
      id: backup.id,
      filename: backup.filename || 'unknown',
      connectionId: backup.connectionId,
      connectionName: backup.connectionName || backup.connection?.name || 'Unknown',
      connectionType: backup.connectionType || backup.connection?.type || 'unknown',
      status: backup.status,
      fileSize: backup.fileSize ? parseInt(backup.fileSize) : null,
      compressedSize: backup.compressedSize ? parseInt(backup.compressedSize) : null,
      filePath: backup.filePath,
      createdAt: backup.createdAt,
      completedAt: backup.completedAt,
    };
  },

  toFileDetailResponse(backup: any): FileDetail {
    return {
      ...this.toFileResponse(backup),
      durationMs: backup.durationMs,
      errorMessage: backup.errorMessage,
      type: backup.type || 'manual',
      s3Key: backup.filePath?.startsWith('minio:') ? backup.filePath.replace('minio:', '') : undefined,
      s3Bucket: backup.filePath?.startsWith('minio:') ? BUCKET_NAME : undefined,
      s3Region: backup.filePath?.startsWith('minio:') ? 'us-east-1' : undefined,
    };
  },
};

export default fileService;
