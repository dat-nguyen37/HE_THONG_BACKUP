import RetentionConfig from "../../../database/models/RetentionConfig";
import retentionService from "./retention.service";

/**
 * Retention Scheduler Service
 * Background scheduler để tự động chạy retention policies
 * Kiểm tra mỗi N phút và xóa file backup cũ theo config
 */

// Interval from env, default 1 hour (3600000ms)
const RETENTION_CHECK_INTERVAL =
  parseInt(process.env.RETENTION_CHECK_INTERVAL || "3600000", 10) || 3600000;

const retentionScheduler = {
  intervalId: null as NodeJS.Timeout | null,

  /**
   * Start the retention scheduler
   */
  start(): void {
    console.log("🧹 Starting retention scheduler...");

    // Run immediately on start (with small delay to let server warm up)
    setTimeout(() => {
      this.executeAllRetentions().catch((err) => {
        console.error("❌ Retention scheduler initial check failed:", err);
      });
    }, 10_000); // 10 seconds delay on startup

    // Then run at configured interval
    this.intervalId = setInterval(() => {
      this.executeAllRetentions().catch((err) => {
        console.error("❌ Retention scheduler check failed:", err);
      });
    }, RETENTION_CHECK_INTERVAL);

    const intervalMinutes = Math.round(RETENTION_CHECK_INTERVAL / 60000);
    console.log(
      `✅ Retention scheduler started (checking every ${intervalMinutes} minutes)`,
    );
  },

  /**
   * Stop the retention scheduler
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("⏹️ Retention scheduler stopped");
    }
  },

  /**
   * Execute all active retention policies for all users
   */
  async executeAllRetentions(): Promise<void> {
    try {
      // Find all unique users who have active retention configs
      const activeConfigs = await RetentionConfig.findAll({
        where: { isActive: true },
        attributes: ["createdBy"],
        group: ["createdBy"],
      });

      if (activeConfigs.length === 0) {
        console.log("🧹 No active retention configs found, skipping...");
        return;
      }

      console.log(
        `🧹 Running retention for ${activeConfigs.length} user(s)...`,
      );

      for (const config of activeConfigs) {
        const userId = (config as any).createdBy;
        try {
          const results = await this.executeRetentionForUser(userId);
          if (results.length > 0) {
            for (const result of results) {
              console.log(
                `  ✅ [${result.configName}] Deleted ${result.deletedCount} file(s) from ${result.connectionName}`,
              );
            }
          }
        } catch (error) {
          console.error(
            `❌ Retention failed for user ${userId}:`,
            error,
          );
        }
      }

      console.log("🧹 Retention check completed");
    } catch (error) {
      console.error("❌ Retention scheduler error:", error);
    }
  },

  /**
   * Execute retention for a specific user
   * Dùng chung logic với retentionService (có chốt giữ tối thiểu N bản)
   */
  async executeRetentionForUser(
    userId: string,
  ): Promise<
    { configName: string; connectionName: string; deletedCount: number }[]
  > {
    return retentionService.executeRetention(userId);
  },
};

export default retentionScheduler;
