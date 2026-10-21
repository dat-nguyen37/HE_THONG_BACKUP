import { Op } from "sequelize";
import alertRepository from "../repositories/alert.repository";
import notificationService from "../../email/services/notification.service";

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

  /** Dải thống kê trang Cảnh báo: tính trên cảnh báo chưa ẩn */
  async getStats(userId: string) {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [rows, last7Days] = await Promise.all([
      alertRepository.countBySeverity(userId),
      alertRepository.countCreatedSince(userId, since),
    ]);
    const of = (severity: string) => rows.find((r) => r.severity === severity)?.count ?? 0;
    return {
      total: rows.reduce((s, r) => s + r.count, 0),
      unread: rows.reduce((s, r) => s + r.unread, 0),
      error: of("error"),
      warning: of("warning"),
      info: of("info"),
      last7Days,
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

  /** Sao lưu thất bại trong 24 giờ chưa có cảnh báo (vd. lỗi trước khi kịp tạo cảnh báo) */
  async checkFailedBackups(userId: string): Promise<number> {
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const failedBackups = await alertRepository.findFailedBackups(userId, last24h);
    let created = 0;

    for (const backup of failedBackups) {
      const existingAlert = await alertRepository.findByBackupId(userId, backup.id, "backup_failed");
      if (!existingAlert) {
        await this.create({
          userId,
          type: "backup_failed",
          severity: "error",
          title: `Sao lưu thất bại: ${(backup as any).connectionName}`,
          message: (backup as any).errorMessage || "Không rõ nguyên nhân — mở chi tiết bản sao lưu để xem log.",
          connectionId: (backup as any).connectionId,
          backupId: backup.id,
        });
        created++;
      }
    }
    return created;
  },

  /**
   * CSDL không có bản sao lưu thành công trong `days` ngày → cảnh báo (mỗi CSDL một cảnh báo đang mở).
   * Có bản sao lưu mới → tự đóng cảnh báo cũ. CSDL mới thêm chưa đủ `days` ngày thì bỏ qua.
   */
  async checkMissingBackups(userId: string, days = 7): Promise<number> {
    if (!days || days <= 0) return 0;
    const thresholdDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const connections = await alertRepository.findUserConnections(userId);
    let created = 0;

    for (const conn of connections) {
      const recentBackup = await alertRepository.findRecentBackup(userId, conn.id, thresholdDate);
      if (recentBackup) {
        await alertRepository.resolveOpenAlerts(userId, "no_backup", conn.id);
        continue;
      }
      if (conn.createdAt && new Date(conn.createdAt) > thresholdDate) continue;

      const existingAlert = await alertRepository.findExistingAlert(userId, {
        userId,
        connectionId: conn.id,
        type: "no_backup",
        isDismissed: false,
      });
      if (existingAlert) continue;

      const last = await alertRepository.findLastCompletedBackup(userId, conn.id);
      const lastText = last
        ? `Lần sao lưu thành công gần nhất: ${new Date(last.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}.`
        : "Chưa có bản sao lưu thành công nào.";
      await this.create({
        userId,
        type: "no_backup",
        severity: "warning",
        title: `Lâu chưa sao lưu: ${conn.name}`,
        message: `CSDL "${conn.name}" không có bản sao lưu thành công trong ${days} ngày. ${lastText} Kiểm tra lịch chạy hoặc sao lưu thủ công.`,
        connectionId: conn.id,
      });
      created++;
    }
    return created;
  },

  /** Kho dùng quá `thresholdPercent`% hạn mức (STORAGE_CAPACITY_GB) → tối đa một cảnh báo mỗi ngày */
  async checkStorageWarnings(userId: string, thresholdPercent = 80): Promise<number> {
    if (!thresholdPercent || thresholdPercent <= 0) return 0;
    const totalSize = await alertRepository.getTotalStorageSize(userId);
    const capacityGB = parseInt(process.env.STORAGE_CAPACITY_GB || "100") || 100;
    const usedPercent = (totalSize / (capacityGB * 1024 * 1024 * 1024)) * 100;
    if (usedPercent < thresholdPercent) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const existingAlert = await alertRepository.findExistingAlert(userId, {
      userId,
      type: "storage_warning",
      createdAt: { [Op.gte]: today },
    });
    if (existingAlert) return 0;

    await this.create({
      userId,
      type: "storage_warning",
      severity: usedPercent >= 95 ? "error" : "warning",
      title: `Kho lưu trữ đã dùng ${usedPercent.toFixed(1).replace(".", ",")}%`,
      message: `Các bản sao lưu đang chiếm ${usedPercent.toFixed(1).replace(".", ",")}% hạn mức ${capacityGB} GB (ngưỡng cảnh báo ${thresholdPercent}%). Giảm thời gian lưu giữ, xoá bản cũ hoặc tăng STORAGE_CAPACITY_GB.`,
    });
    return 1;
  },

  /** Chạy mọi kiểm tra cho một user theo ngưỡng trong cài đặt thông báo */
  async runChecks(userId: string): Promise<{ failed: number; missing: number; storage: number }> {
    const prefs = await notificationService.getPreferences(userId);
    return {
      failed: await this.checkFailedBackups(userId),
      missing: await this.checkMissingBackups(userId, prefs.missingBackupDays ?? 7),
      storage: await this.checkStorageWarnings(userId, prefs.storageWarningPercent ?? 80),
    };
  },

  async listActiveUserIds(): Promise<string[]> {
    return alertRepository.findActiveUserIds();
  },
};

export default alertService;
