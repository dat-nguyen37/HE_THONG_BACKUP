import dashboardRepository from '../repositories/dashboard.repository';
import healthCheckService from '../../ssh/services/health-check.service';
import {
  DashboardOverview,
  RecentActivity,
  StorageByConnection,
  ConnectionHealthSummary,
  DashboardInsights,
  BackupTrendPoint,
} from '../types/dashboard.types';

const RUNNING_STATUSES = ['pending', 'dumping', 'compressing', 'uploading'];

/** YYYY-MM-DD của một thời điểm theo giờ Việt Nam */
function vnDateKey(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(d);
}

function toDateKey(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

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

  /** Số liệu cho biểu đồ Tổng quan: xu hướng sao lưu, tỉ lệ thành công, lịch sắp chạy, đồng bộ, dung lượng */
  async getInsights(userId: string, days = 14): Promise<DashboardInsights> {
    const span = Math.min(Math.max(days, 1), 90);
    // Đầu ngày (giờ VN) của ngày cũ nhất trong khoảng — lấy dư 1 ngày rồi lọc theo key
    const startDate = new Date(Date.now() - span * 24 * 60 * 60 * 1000);

    const [trendRows, restoreRows, schedules, syncJobs, syncRows, usedBytes] = await Promise.all([
      dashboardRepository.getBackupTrend(userId, startDate),
      dashboardRepository.countRestoresByStatus(userId, startDate),
      dashboardRepository.getSchedules(userId),
      dashboardRepository.countSyncJobs(userId),
      dashboardRepository.getSyncRunStats(userId, startDate),
      dashboardRepository.getTotalStorageSize(userId),
    ]);

    // Khung ngày đầy đủ (kể cả ngày không có bản nào)
    const byDate = new Map<string, BackupTrendPoint>();
    for (let i = span - 1; i >= 0; i--) {
      const key = vnDateKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
      byDate.set(key, { date: key, completed: 0, failed: 0, totalSize: 0 });
    }

    const backups = { completed: 0, failed: 0, cancelled: 0, running: 0 };
    let durationSum = 0;
    let durationCount = 0;
    for (const r of trendRows) {
      const count = parseInt(r.count) || 0;
      const point = byDate.get(toDateKey(r.date));
      if (r.status === 'completed') {
        backups.completed += count;
        if (r.avgDurationMs != null) {
          durationSum += Number(r.avgDurationMs) * count;
          durationCount += count;
        }
        if (point) {
          point.completed += count;
          point.totalSize += parseInt(r.totalSize) || 0;
        }
      } else if (r.status === 'failed') {
        backups.failed += count;
        if (point) point.failed += count;
      } else if (r.status === 'cancelled') {
        backups.cancelled += count;
      } else if (RUNNING_STATUSES.includes(r.status)) {
        backups.running += count;
      }
    }
    const finished = backups.completed + backups.failed;

    const restores = { completed: 0, failed: 0, total: 0 };
    for (const r of restoreRows) {
      const count = parseInt(r.count) || 0;
      restores.total += count;
      if (r.status === 'completed') restores.completed += count;
      if (r.status === 'failed') restores.failed += count;
    }

    const now = Date.now();
    const upcoming = schedules
      .filter((s) => s.isActive && s.nextRunAt && new Date(s.nextRunAt).getTime() >= now - 60_000)
      .sort((a, b) => new Date(a.nextRunAt!).getTime() - new Date(b.nextRunAt!).getTime())
      .slice(0, 5)
      .map((s) => ({ id: s.id, name: s.name, type: s.type, nextRunAt: new Date(s.nextRunAt!).toISOString() }));

    const sync = { jobsTotal: syncJobs.total, jobsActive: syncJobs.active, runsCompleted: 0, runsFailed: 0, runsPartial: 0, filesSynced: 0 };
    for (const r of syncRows) {
      const count = parseInt(r.count) || 0;
      sync.filesSynced += parseInt(r.successFiles) || 0;
      if (r.status === 'completed') sync.runsCompleted += count;
      if (r.status === 'failed') sync.runsFailed += count;
      if (r.status === 'partial') sync.runsPartial += count;
    }

    const capacityGB = parseInt(process.env.STORAGE_CAPACITY_GB || '100') || 100;

    return {
      days: span,
      trend: Array.from(byDate.values()),
      backups: {
        ...backups,
        successRate: finished > 0 ? Math.round((backups.completed / finished) * 1000) / 10 : null,
        avgDurationMs: durationCount > 0 ? Math.round(durationSum / durationCount) : null,
      },
      restores,
      schedules: {
        total: schedules.length,
        active: schedules.filter((s) => s.isActive).length,
        failing: schedules.filter((s) => s.isActive && s.consecutiveFailures > 0).length,
        upcoming,
      },
      sync,
      storage: { usedBytes, capacityBytes: capacityGB * 1024 * 1024 * 1024 },
    };
  },
};

export default dashboardService;
