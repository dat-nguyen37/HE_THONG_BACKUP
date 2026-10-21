import { Op, fn, col, literal } from 'sequelize';
import Alert from '../../../database/models/Alert';
import Backup from '../../../database/models/Backup';
import Connection from '../../../database/models/Connection';
import User from '../../../database/models/User';

/**
 * Alert Repository
 * Database operations cho Alert
 */
const alertRepository = {
  async findWithPagination(
    userId: string,
    options: { unreadOnly?: boolean; severity?: string },
    limit: number,
    offset: number
  ): Promise<{ count: number; rows: any[] }> {
    const where: any = { userId, isDismissed: false };

    if (options.unreadOnly) {
      where.isRead = false;
    }

    if (options.severity) {
      where.severity = options.severity;
    }

    return Alert.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });
  },

  /** Cảnh báo đang hiển thị (chưa ẩn) theo mức độ + số chưa đọc */
  async countBySeverity(userId: string): Promise<{ severity: string; count: number; unread: number }[]> {
    const rows: any[] = await Alert.findAll({
      where: { userId, isDismissed: false },
      attributes: [
        'severity',
        [fn('COUNT', col('id')), 'count'],
        [fn('SUM', literal('CASE WHEN is_read = false THEN 1 ELSE 0 END')), 'unread'],
      ],
      group: ['severity'],
      raw: true,
    });
    return rows.map((r) => ({ severity: r.severity, count: Number(r.count), unread: Number(r.unread) }));
  },

  async countCreatedSince(userId: string, since: Date): Promise<number> {
    return Alert.count({ where: { userId, isDismissed: false, createdAt: { [Op.gte]: since } } });
  },

  async countUnread(userId: string): Promise<number> {
    return Alert.count({
      where: { userId, isRead: false, isDismissed: false },
    });
  },

  async markAsRead(id: string, userId: string): Promise<void> {
    await Alert.update({ isRead: true }, { where: { id, userId } });
  },

  async markAllAsRead(userId: string): Promise<void> {
    await Alert.update({ isRead: true }, { where: { userId, isRead: false } });
  },

  async dismiss(id: string, userId: string): Promise<void> {
    await Alert.update({ isDismissed: true }, { where: { id, userId } });
  },

  async create(data: any): Promise<any> {
    return Alert.create(data);
  },

  async findByBackupId(userId: string, backupId: string, type: string): Promise<any | null> {
    return Alert.findOne({
      where: { userId, backupId, type },
    });
  },

  async findExistingAlert(userId: string, where: any): Promise<any | null> {
    return Alert.findOne({ where });
  },

  // ── Backup queries (for alert checks) ──────────────────────────────────

  async findFailedBackups(userId: string, since: Date): Promise<any[]> {
    return Backup.findAll({
      where: {
        createdBy: userId,
        status: 'failed',
        createdAt: { [Op.gte]: since },
      },
    });
  },

  /** Bản sao lưu thành công gần nhất của một CSDL (null nếu chưa có) */
  async findLastCompletedBackup(userId: string, connectionId: string): Promise<any | null> {
    return Backup.findOne({
      where: { createdBy: userId, connectionId, status: 'completed' },
      attributes: ['id', 'createdAt'],
      order: [['createdAt', 'DESC']],
    });
  },

  /** Đóng các cảnh báo còn mở (đã có điều kiện mới, vd. CSDL vừa được sao lưu) */
  async resolveOpenAlerts(userId: string, type: string, connectionId: string): Promise<number> {
    const [count] = await Alert.update(
      { isDismissed: true, isRead: true },
      { where: { userId, type, connectionId, isDismissed: false } },
    );
    return count;
  },

  async findActiveUserIds(): Promise<string[]> {
    const users = await User.findAll({ attributes: ['id'], where: { status: 'active' } as any });
    return users.map((u: any) => u.id);
  },

  async findRecentBackup(userId: string, connectionId: string, since: Date): Promise<any | null> {
    return Backup.findOne({
      where: {
        createdBy: userId,
        connectionId,
        status: 'completed',
        createdAt: { [Op.gte]: since },
      },
    });
  },

  async getTotalStorageSize(userId: string): Promise<number> {
    const result = await Backup.findOne({
      where: { createdBy: userId, status: 'completed' },
      attributes: [[fn('SUM', col('file_size')), 'totalSize']],
      raw: true,
    });
    return parseInt((result as any)?.totalSize) || 0;
  },

  // ── Connection queries (for alert checks) ──────────────────────────────

  async findUserConnections(userId: string): Promise<any[]> {
    return Connection.findAll({
      where: { createdBy: userId },
    });
  },
};

export default alertRepository;
