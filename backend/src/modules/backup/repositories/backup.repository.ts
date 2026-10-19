import { Op, WhereOptions } from 'sequelize';
import Backup from '../../../database/models/Backup';
import { CreateBackupDTO } from '../types/backup.types';

/**
 * Backup Repository
 * Database operations cho backups
 */
const backupRepository = {
  async findAndCount(
    userId: string,
    filters: { connectionId?: string; status?: string; search?: string },
    limit = 20,
    offset = 0,
  ): Promise<{ rows: Backup[]; count: number }> {
    const where: WhereOptions = { createdBy: userId };
    if (filters.connectionId) Object.assign(where, { connectionId: filters.connectionId });
    if (filters.status) Object.assign(where, { status: filters.status });
    if (filters.search) {
      // Escape ký tự đại diện của LIKE để tìm đúng chuỗi người dùng gõ
      const like = `%${filters.search.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
      Object.assign(where, {
        [Op.or]: [{ connectionName: { [Op.iLike]: like } }, { filename: { [Op.iLike]: like } }],
      });
    }
    return Backup.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });
  },

  async findById(id: string, userId: string): Promise<Backup | null> {
    return Backup.findOne({
      where: { id, createdBy: userId },
    });
  },

  async findByConnectionId(connectionId: string, userId: string, limit = 10): Promise<Backup[]> {
    return Backup.findAll({
      where: { connectionId, createdBy: userId },
      order: [['createdAt', 'DESC']],
      limit,
    });
  },

  async create(data: {
    connectionId: string;
    connectionName: string;
    connectionType: string;
    type: string;
    createdBy: string;
  }): Promise<Backup> {
    return Backup.create({
      ...data,
      status: 'pending',
      progress: 0,
      startedAt: new Date(),
    } as any);
  },

  async updateStatus(
    id: string,
    status: string,
    data?: Partial<{
      progress: number;
      filename: string;
      filePath: string;
      fileSize: number;
      compressedSize: number;
      checksum: string;
      dumpStartedAt: Date;
      dumpCompletedAt: Date;
      completedAt: Date;
      durationMs: number;
      errorMessage: string;
      errorStack: string;
    }>
  ): Promise<Backup | null> {
    const backup = await Backup.findByPk(id);
    if (!backup) return null;

    const updateData: any = { status, ...data };
    if (status === 'completed' || status === 'failed') {
      updateData.completedAt = new Date();
      updateData.durationMs = Date.now() - backup.startedAt.getTime();
    }

    await backup.update(updateData);
    return backup;
  },

  async count(userId: string): Promise<number> {
    return Backup.count({
      where: { createdBy: userId },
    });
  },

  async getStats(userId: string) {
    const backups = await Backup.findAll({
      where: { createdBy: userId },
      attributes: ['status', 'fileSize', 'compressedSize', 'createdAt'],
      order: [['createdAt', 'DESC']],
    });

    const total = backups.length;
    const successful = backups.filter(b => b.status === 'completed').length;
    const failed = backups.filter(b => b.status === 'failed').length;
    // BIGINT được pg trả về dạng chuỗi → phải ép số, nếu không reduce sẽ nối chuỗi
    const totalSize = backups.reduce((sum, b) => sum + (Number(b.fileSize) || 0), 0);
    const lastBackup = backups.length > 0 ? backups[0].createdAt : null;

    return {
      totalBackups: total,
      successfulBackups: successful,
      failedBackups: failed,
      totalSizeBytes: totalSize,
      lastBackupAt: lastBackup,
    };
  },

  async getRecentBackups(userId: string, connectionId?: string): Promise<Backup[]> {
    const where: any = { createdBy: userId };
    if (connectionId) where.connectionId = connectionId;

    return Backup.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: 10,
    });
  },
};

export default backupRepository;
