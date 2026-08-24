import dashboardRepository from '../repositories/dashboard.repository';
import healthCheckService from '../../ssh/services/health-check.service';
import {
  DashboardOverview,
  RecentActivity,
  StorageByConnection,
  ConnectionHealthSummary,
} from '../types/dashboard.types';

/**
 * Dashboard Service
 * Business logic cho dashboard
 */
const dashboardService = {
  async getOverview(userId: string): Promise<DashboardOverview> {
    const [
      totalConnections,
      totalBackups,
      totalStorageBytes,
      backupsLast24h,
      restoresLast24h,
      unreadAlerts,
    ] = await Promise.all([
      dashboardRepository.countConnections(userId),
      dashboardRepository.countCompletedBackups(userId),
      dashboardRepository.getTotalStorageSize(userId),
      dashboardRepository.countBackupsLast24h(userId),
      dashboardRepository.countRestoresLast24h(userId),
      dashboardRepository.countUnreadAlerts(userId),
    ]);

    return {
      totalConnections,
      totalBackups,
      totalStorageBytes,
      backupsLast24h,
      restoresLast24h,
      unreadAlerts,
    };
  },

  async getRecentActivity(userId: string, limit = 10): Promise<RecentActivity[]> {
    const [backups, restores] = await Promise.all([
      dashboardRepository.getRecentBackups(userId, limit),
      dashboardRepository.getRecentRestores(userId, limit),
    ]);

    const activities: RecentActivity[] = [
      ...backups.map((b: any) => ({
        id: b.id,
        type: 'backup' as const,
        connectionName: b.connectionName,
        connectionType: b.connectionType,
        status: b.status,
        startedAt: b.startedAt,
        completedAt: b.completedAt,
        errorMessage: b.errorMessage,
      })),
      ...restores.map((r: any) => ({
        id: r.id,
        type: 'restore' as const,
        connectionName: r.targetConnectionName,
        connectionType: r.targetDatabaseName,
        status: r.status,
        startedAt: r.startedAt,
        completedAt: r.completedAt,
        errorMessage: r.errorMessage,
      })),
    ];

    return activities
      .sort((a, b) => new Date(b.startedAt || 0).getTime() - new Date(a.startedAt || 0).getTime())
      .slice(0, limit);
  },

  async getStorageByConnection(userId: string): Promise<StorageByConnection[]> {
    const results = await dashboardRepository.getStorageByConnection(userId);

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

    const results = await dashboardRepository.getStorageByTime(userId, startDate);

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
