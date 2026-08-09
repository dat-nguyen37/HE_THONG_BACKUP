import { Op } from "sequelize";
import Alert from "../database/models/Alert";
import Backup from "../database/models/Backup";
import Connection from "../database/models/Connection";

/**
 * Alert Service
 * Quản lý cảnh báo hệ thống
 */
const alertService = {
  /**
   * Get all alerts for user with pagination
   */
  async getAll(userId: string, options?: { unreadOnly?: boolean; page?: number; limit?: number; severity?: string }): Promise<{ alerts: Alert[]; total: number; page: number; totalPages: number }> {
    const page = options?.page || 1;
    const limit = options?.limit || 10;
    const offset = (page - 1) * limit;

    const where: any = { userId, isDismissed: false };

    if (options?.unreadOnly) {
      where.isRead = false;
    }

    if (options?.severity) {
      where.severity = options.severity;
    }

    const { count, rows } = await Alert.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
    });

    return {
      alerts: rows,
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    };
  },

  /**
   * Get unread alert count
   */
  async getUnreadCount(userId: string): Promise<number> {
    return Alert.count({
      where: { userId, isRead: false, isDismissed: false },
    });
  },

  /**
   * Mark alert as read
   */
  async markAsRead(id: string, userId: string): Promise<void> {
    await Alert.update(
      { isRead: true },
      { where: { id, userId } }
    );
  },

  /**
   * Mark all alerts as read
   */
  async markAllAsRead(userId: string): Promise<void> {
    await Alert.update(
      { isRead: true },
      { where: { userId, isRead: false } }
    );
  },

  /**
   * Dismiss alert
   */
  async dismiss(id: string, userId: string): Promise<void> {
    await Alert.update(
      { isDismissed: true },
      { where: { id, userId } }
    );
  },

  /**
   * Create alert
   */
  async create(data: {
    userId: string;
    type: string;
    severity: string;
    title: string;
    message: string;
    connectionId?: string;
    backupId?: string;
    restoreId?: string;
  }): Promise<Alert> {
    return Alert.create(data as any);
  },

  /**
   * Check for failed backups and create alerts
   */
  async checkFailedBackups(userId: string): Promise<void> {
    // Find failed backups in last 24 hours that don't have alerts
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const failedBackups = await Backup.findAll({
      where: {
        createdBy: userId,
        status: "failed",
        createdAt: { [Op.gte]: last24h },
      },
    });

    for (const backup of failedBackups) {
      // Check if alert already exists for this backup
      const existingAlert = await Alert.findOne({
        where: {
          userId,
          backupId: backup.id,
          type: "backup_failed",
        },
      });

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

  /**
   * Check for connections without recent backups
   */
  async checkMissingBackups(userId: string, daysThreshold = 7): Promise<void> {
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - daysThreshold);

    // Get all connections
    const connections = await Connection.findAll({
      where: { createdBy: userId },
    });

    for (const conn of connections) {
      // Check if there's a recent backup
      const recentBackup = await Backup.findOne({
        where: {
          createdBy: userId,
          connectionId: conn.id,
          status: "completed",
          createdAt: { [Op.gte]: thresholdDate },
        },
      });

      if (!recentBackup) {
        // Check if alert already exists
        const existingAlert = await Alert.findOne({
          where: {
            userId,
            connectionId: conn.id,
            type: "no_backup",
            isDismissed: false,
          },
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

  /**
   * Check storage warnings
   */
  async checkStorageWarnings(userId: string, thresholdPercent = 80): Promise<void> {
    // Get total storage
    const result = await Backup.findOne({
      where: { createdBy: userId, status: "completed" },
      attributes: [[(await import("sequelize")).fn("SUM", (await import("sequelize")).col("file_size")), "totalSize"]],
      raw: true,
    });

    const totalSize = parseInt((result as any)?.totalSize) || 0;
    const capacityBytes = 50 * 1024 * 1024 * 1024; // 50GB default
    const usedPercent = (totalSize / capacityBytes) * 100;

    if (usedPercent >= thresholdPercent) {
      // Check if alert already exists today
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const existingAlert = await Alert.findOne({
        where: {
          userId,
          type: "storage_warning",
          createdAt: { [Op.gte]: today },
        },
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

  /**
   * Run all alert checks for user
   */
  async runChecks(userId: string): Promise<void> {
    await this.checkFailedBackups(userId);
    await this.checkMissingBackups(userId);
    await this.checkStorageWarnings(userId);
  },
};

export default alertService;
