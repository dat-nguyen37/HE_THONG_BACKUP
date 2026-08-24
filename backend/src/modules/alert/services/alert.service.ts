import { Op } from "sequelize";
import alertRepository from "../repositories/alert.repository";

/**
 * Alert Service
 * Quản lý cảnh báo hệ thống
 */
const alertService = {
  async getAll(userId: string, options?: { unreadOnly?: boolean; page?: number; limit?: number; severity?: string }) {
    const page = options?.page || 1;
    const limit = options?.limit || 10;
    const offset = (page - 1) * limit;

    const { count, rows } = await alertRepository.findWithPagination(
      userId,
      { unreadOnly: options?.unreadOnly, severity: options?.severity },
      limit,
      offset
    );

    return {
      alerts: rows,
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    };
  },

  async getUnreadCount(userId: string): Promise<number> {
    return alertRepository.countUnread(userId);
  },

  async markAsRead(id: string, userId: string): Promise<void> {
    await alertRepository.markAsRead(id, userId);
  },

  async markAllAsRead(userId: string): Promise<void> {
    await alertRepository.markAllAsRead(userId);
  },

  async dismiss(id: string, userId: string): Promise<void> {
    await alertRepository.dismiss(id, userId);
  },

  async create(data: {
    userId: string;
    type: string;
    severity: string;
    title: string;
    message: string;
    connectionId?: string;
    backupId?: string;
    restoreId?: string;
  }) {
    return alertRepository.create(data);
  },

  async checkFailedBackups(userId: string): Promise<void> {
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const failedBackups = await alertRepository.findFailedBackups(userId, last24h);

    for (const backup of failedBackups) {
      const existingAlert = await alertRepository.findByBackupId(
        userId,
        backup.id,
        "backup_failed"
      );

      if (!existingAlert) {
        await this.create({
          userId,
          type: "backup_failed",
          severity: "error",
          title: "Backup Failed",
          message: `Backup for "${(backup as any).connectionName}" failed. Please check the backup details.`,
          connectionId: (backup as any).connectionId,
          backupId: backup.id,
        });
      }
    }
  },

  async checkMissingBackups(userId: string, daysThreshold = 7): Promise<void> {
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - daysThreshold);

    const connections = await alertRepository.findUserConnections(userId);

    for (const conn of connections) {
      const recentBackup = await alertRepository.findRecentBackup(userId, conn.id, thresholdDate);

      if (!recentBackup) {
        const existingAlert = await alertRepository.findExistingAlert(userId, {
          userId,
          connectionId: conn.id,
          type: "no_backup",
          isDismissed: false,
        });

        if (!existingAlert) {
          await this.create({
            userId,
            type: "no_backup",
            severity: "warning",
            title: "Missing Backup",
            message: `Connection "${conn.name}" hasn't been backed up in ${daysThreshold} days.`,
            connectionId: conn.id,
          });
        }
      }
    }
  },

  async checkStorageWarnings(userId: string, thresholdPercent = 80): Promise<void> {
    const totalSize = await alertRepository.getTotalStorageSize(userId);
    const capacityBytes = 50 * 1024 * 1024 * 1024;
    const usedPercent = (totalSize / capacityBytes) * 100;

    if (usedPercent >= thresholdPercent) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const existingAlert = await alertRepository.findExistingAlert(userId, {
        userId,
        type: "storage_warning",
        createdAt: { [Op.gte]: today },
      });

      if (!existingAlert) {
        await this.create({
          userId,
          type: "storage_warning",
          severity: "warning",
          title: "Storage Warning",
          message: `Storage usage is at ${usedPercent.toFixed(1)}%. Consider cleaning up old backups.`,
        });
      }
    }
  },

  async runChecks(userId: string): Promise<void> {
    await this.checkFailedBackups(userId);
    await this.checkMissingBackups(userId);
    await this.checkStorageWarnings(userId);
  },
};

export default alertService;
