import { fn, col, literal, Op } from "sequelize";
import Backup from "../database/models/Backup";
import Connection from "../database/models/Connection";
import Restore from "../database/models/Restore";
import Alert from "../database/models/Alert";
import healthCheckService from "./health-check.service";
import {
  DashboardOverview,
  RecentActivity,
  StorageByConnection,
  ConnectionHealthSummary,
} from "../types/dashboard.types";

/**
 * Dashboard Service
 * Business logic cho dashboard
 */
const dashboardService = {
  async getOverview(userId: string): Promise<DashboardOverview> {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [
      totalConnections,
      totalBackups,
      storageResult,
      backupsLast24h,
      restoresLast24h,
      unreadAlerts,
    ] = await Promise.all([
      Connection.count({ where: { createdBy: userId } }),
      Backup.count({ where: { createdBy: userId, status: "completed" } }),
      Backup.findAll({
        where: { createdBy: userId, status: "completed" },
        attributes: [[fn("SUM", col("file_size")), "totalSize"]],
        raw: true,
      }),
      Backup.count({
        where: { createdBy: userId, createdAt: { [Op.gte]: last24h } },
      }),
      Restore.count({
        where: { createdBy: userId, createdAt: { [Op.gte]: last24h } },
      }),
      Alert.count({
        where: { userId, isRead: false, isDismissed: false },
      }),
    ]);

    const totalStorageBytes =
      parseInt((storageResult[0] as any)?.totalSize) || 0;

    return {
      totalConnections,
      totalBackups,
      totalStorageBytes,
      backupsLast24h,
      restoresLast24h,
      unreadAlerts,
    };
  },

  async getRecentActivity(
    userId: string,
    limit = 10,
  ): Promise<RecentActivity[]> {
    const [backups, restores] = await Promise.all([
      Backup.findAll({
        where: { createdBy: userId },
        attributes: [
          "id",
          "status",
          "connectionName",
          "connectionType",
          "startedAt",
          "completedAt",
          "errorMessage",
          "createdAt",
        ],
        order: [["createdAt", "DESC"]],
        limit,
      }),
      Restore.findAll({
        where: { createdBy: userId },
        attributes: [
          "id",
          "status",
          "targetConnectionName",
          "targetDatabaseName",
          "startedAt",
          "completedAt",
          "errorMessage",
          "createdAt",
        ],
        order: [["createdAt", "DESC"]],
        limit,
      }),
    ]);

    const activities: RecentActivity[] = [
      ...backups.map((b: any) => ({
        id: b.id,
        type: "backup" as const,
        connectionName: b.connectionName,
        connectionType: b.connectionType,
        status: b.status,
        startedAt: b.startedAt,
        completedAt: b.completedAt,
        errorMessage: b.errorMessage,
      })),
      ...restores.map((r: any) => ({
        id: r.id,
        type: "restore" as const,
        connectionName: r.targetConnectionName,
        connectionType: r.targetDatabaseName,
        status: r.status,
        startedAt: r.startedAt,
        completedAt: r.completedAt,
        errorMessage: r.errorMessage,
      })),
    ];

    return activities
      .sort(
        (a, b) =>
          new Date(b.startedAt || 0).getTime() -
          new Date(a.startedAt || 0).getTime(),
      )
      .slice(0, limit);
  },

  async getStorageByConnection(userId: string): Promise<StorageByConnection[]> {
    const results = await Backup.findAll({
      where: { createdBy: userId, status: "completed" },
      attributes: [
        "connectionId",
        "connectionName",
        "connectionType",
        [fn("SUM", col("file_size")), "totalSize"],
        [fn("COUNT", col("id")), "backupCount"],
      ],
      group: ["connectionId", "connectionName", "connectionType"],
      raw: true,
    });

    return results.map((r: any) => ({
      connectionId: r.connectionId,
      connectionName: r.connectionName,
      connectionType: r.connectionType,
      totalSize: parseInt(r.totalSize) || 0,
      backupCount: parseInt(r.backupCount) || 0,
    }));
  },

  async getStorageByTime(userId: string, days = 7): Promise<any[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const results = await Backup.findAll({
      where: {
        createdBy: userId,
        status: "completed",
        createdAt: { [Op.gte]: startDate },
      },
      attributes: [
        [fn("DATE", col("created_at")), "date"],
        [fn("SUM", col("file_size")), "totalSize"],
        [fn("COUNT", col("id")), "backupCount"],
      ],
      group: [fn("DATE", col("created_at"))],
      order: [[fn("DATE", col("created_at")), "ASC"]],
      raw: true,
    });

    return results.map((r: any) => ({
      date: r.date,
      totalSize: parseInt(r.totalSize) || 0,
      backupCount: parseInt(r.backupCount) || 0,
    }));
  },

  async getHealthSummary(userId: string): Promise<ConnectionHealthSummary> {
    const summary = await healthCheckService.getHealthSummary(userId);
    return {
      ...summary,
      lastCheckedAt: summary.lastCheckedAt?.toISOString() || null,
    };
  },
};

export default dashboardService;
