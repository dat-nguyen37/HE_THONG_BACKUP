import { fn, col, literal, Op } from 'sequelize';
import Backup from '../../../database/models/Backup';
import Connection from '../../../database/models/Connection';
import Restore from '../../../database/models/Restore';
import Alert from '../../../database/models/Alert';
import BackupSchedule from '../../../database/models/BackupSchedule';
import FileSyncJob from '../../../database/models/FileSyncJob';
import FileSyncRun from '../../../database/models/FileSyncRun';

/** Ngày theo giờ Việt Nam (DB lưu timestamptz) — biểu đồ theo ngày không lệch 7 tiếng */
const LOCAL_DATE = literal(`DATE(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')`);

/**
 * Dashboard Repository
 * Database queries cho dashboard statistics
 */
const dashboardRepository = {
  async countConnections(userId: string): Promise<number> {
    return Connection.count({ where: { createdBy: userId } });
  },

  async countCompletedBackups(userId: string): Promise<number> {
    return Backup.count({ where: { createdBy: userId, status: 'completed' } });
  },

  async getTotalStorageSize(userId: string): Promise<number> {
    const result = await Backup.findAll({
      where: { createdBy: userId, status: 'completed' },
      attributes: [[fn('SUM', col('file_size')), 'totalSize']],
      raw: true,
    });
    return parseInt((result[0] as any)?.totalSize) || 0;
  },

  async countBackupsLast24h(userId: string): Promise<number> {
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return Backup.count({
      where: { createdBy: userId, createdAt: { [Op.gte]: last24h } },
    });
  },

  async countRestoresLast24h(userId: string): Promise<number> {
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return Restore.count({
      where: { createdBy: userId, createdAt: { [Op.gte]: last24h } },
    });
  },

  async countUnreadAlerts(userId: string): Promise<number> {
    return Alert.count({
      where: { userId, isRead: false, isDismissed: false },
    });
  },

  async getRecentBackups(userId: string, limit: number): Promise<any[]> {
    return Backup.findAll({
      where: { createdBy: userId },
      attributes: [
        'id', 'status', 'connectionName', 'connectionType',
        'startedAt', 'completedAt', 'errorMessage', 'createdAt',
      ],
      order: [['createdAt', 'DESC']],
      limit,
    });
  },

  async getRecentRestores(userId: string, limit: number): Promise<any[]> {
    return Restore.findAll({
      where: { createdBy: userId },
      attributes: [
        'id', 'status', 'targetConnectionName', 'targetDatabaseName',
        'startedAt', 'completedAt', 'errorMessage', 'createdAt',
      ],
      order: [['createdAt', 'DESC']],
      limit,
    });
  },

  async getStorageByConnection(userId: string): Promise<any[]> {
    return Backup.findAll({
      where: { createdBy: userId, status: 'completed' },
      attributes: [
        'connectionId', 'connectionName', 'connectionType',
        [fn('SUM', col('file_size')), 'totalSize'],
        [fn('COUNT', col('id')), 'backupCount'],
      ],
      group: ['connectionId', 'connectionName', 'connectionType'],
      raw: true,
    });
  },

  async getStorageByTime(userId: string, startDate: Date): Promise<any[]> {
    return Backup.findAll({
      where: {
        createdBy: userId,
        status: 'completed',
        createdAt: { [Op.gte]: startDate },
      },
      attributes: [
        [fn('DATE', col('created_at')), 'date'],
        [fn('SUM', col('file_size')), 'totalSize'],
        [fn('COUNT', col('id')), 'backupCount'],
      ],
      group: [fn('DATE', col('created_at'))],
      order: [[fn('DATE', col('created_at')), 'ASC']],
      raw: true,
    });
  },

  /** Số bản sao lưu theo ngày + trạng thái (completed/failed/...) kể từ startDate */
  async getBackupTrend(userId: string, startDate: Date): Promise<any[]> {
    return Backup.findAll({
      where: { createdBy: userId, createdAt: { [Op.gte]: startDate } },
      attributes: [
        [LOCAL_DATE, 'date'],
        'status',
        [fn('COUNT', col('id')), 'count'],
        [fn('SUM', col('file_size')), 'totalSize'],
        [fn('AVG', col('duration_ms')), 'avgDurationMs'],
      ],
      group: [LOCAL_DATE as any, 'status'],
      raw: true,
    });
  },

  async countRestoresByStatus(userId: string, startDate: Date): Promise<any[]> {
    return Restore.findAll({
      where: { createdBy: userId, createdAt: { [Op.gte]: startDate } },
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true,
    });
  },

  async getSchedules(userId: string): Promise<BackupSchedule[]> {
    return BackupSchedule.findAll({
      where: { createdBy: userId },
      attributes: ['id', 'name', 'type', 'isActive', 'nextRunAt', 'lastRunAt', 'lastRunStatus', 'consecutiveFailures'],
    });
  },

  async countSyncJobs(userId: string): Promise<{ total: number; active: number }> {
    const [total, active] = await Promise.all([
      FileSyncJob.count({ where: { createdBy: userId } }),
      FileSyncJob.count({ where: { createdBy: userId, isActive: true } }),
    ]);
    return { total, active };
  },

  async getSyncRunStats(userId: string, startDate: Date): Promise<any[]> {
    return FileSyncRun.findAll({
      where: { createdBy: userId, startedAt: { [Op.gte]: startDate } },
      attributes: [
        'status',
        [fn('COUNT', col('id')), 'count'],
        [fn('SUM', col('success_files')), 'successFiles'],
      ],
      group: ['status'],
      raw: true,
    });
  },
};

export default dashboardRepository;
