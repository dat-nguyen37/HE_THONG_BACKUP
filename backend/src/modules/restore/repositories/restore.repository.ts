import { fn, col } from 'sequelize';
import Restore from '../../../database/models/Restore';
import RestoreLog from '../../../database/models/RestoreLog';
import Connection from '../../../database/models/Connection';

/**
 * Restore Repository
 * Database operations cho restores
 */
const restoreRepository = {
  async findAll(userId: string, limit = 20, offset = 0): Promise<{ items: Restore[]; total: number }> {
    const { rows, count } = await Restore.findAndCountAll({
      where: { createdBy: userId },
      include: [
        { model: Connection, as: 'targetConnection', attributes: ['name', 'type'] },
      ],
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });
    return { items: rows, total: count };
  },

  async findById(id: string, userId: string): Promise<Restore | null> {
    return Restore.findOne({
      where: { id, createdBy: userId },
      include: [
        { model: Connection, as: 'targetConnection', attributes: ['name', 'type'] },
      ],
    });
  },

  async create(data: {
    backupId: string;
    backupFilename: string;
    sourceConnectionId: string;
    sourceConnectionName: string;
    targetConnectionId: string;
    targetConnectionName: string;
    targetDatabaseName: string;
    createdBy: string;
  }): Promise<Restore> {
    return Restore.create({
      ...data,
      status: 'pending',
      progress: 0,
      safetySnapshotCreated: false,
    } as any);
  },

  async updateStatus(id: string, status: string, data?: Partial<{
    progress: number;
    currentStage: string;
    startedAt: Date;
    completedAt: Date;
    durationMs: number;
    errorMessage: string;
    safetySnapshotId: string;
    safetySnapshotCreated: boolean;
  }>): Promise<Restore | null> {
    const restore = await Restore.findByPk(id);
    if (!restore) return null;

    const updateData: any = { status, ...data };
    if (status === 'completed' || status === 'failed' || status === 'cancelled') {
      updateData.completedAt = new Date();
      if (restore.startedAt) {
        updateData.durationMs = Date.now() - restore.startedAt.getTime();
      }
    }

    await restore.update(updateData);
    return restore;
  },

  /** Số lượt theo trạng thái + thời gian TB của lượt thành công */
  async countByStatus(userId: string): Promise<{ status: string; count: number; avgDurationMs: number | null }[]> {
    const rows: any[] = await Restore.findAll({
      where: { createdBy: userId },
      attributes: ['status', [fn('COUNT', col('id')), 'count'], [fn('AVG', col('duration_ms')), 'avgDurationMs']],
      group: ['status'],
      raw: true,
    });
    return rows.map((r) => ({
      status: r.status,
      count: Number(r.count),
      avgDurationMs: r.avgDurationMs === null ? null : Number(r.avgDurationMs),
    }));
  },

  async count(userId: string): Promise<number> {
    return Restore.count({ where: { createdBy: userId } });
  },

  async addLog(restoreId: string, level: string, stage: string, message: string, details?: any): Promise<RestoreLog> {
    return RestoreLog.create({
      restoreId,
      level,
      stage,
      message,
      details: details || null,
    });
  },

  async getLogs(restoreId: string, limit = 100): Promise<RestoreLog[]> {
    return RestoreLog.findAll({
      where: { restoreId },
      order: [['createdAt', 'ASC']],
      limit,
    });
  },
};

export default restoreRepository;
