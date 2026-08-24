import { fn, col, Op } from 'sequelize';
import Backup from '../../../database/models/Backup';
import Connection from '../../../database/models/Connection';
import Restore from '../../../database/models/Restore';
import Alert from '../../../database/models/Alert';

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
};

export default dashboardRepository;
