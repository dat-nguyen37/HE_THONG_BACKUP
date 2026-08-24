import RetentionConfig from "../../../database/models/RetentionConfig";
import Connection from "../../../database/models/Connection";
import Backup from "../../../database/models/Backup";
import User from "../../../database/models/User";
import { Op } from "sequelize";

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
   */
  async executeRetentionForUser(
    userId: string,
  ): Promise<
    { configName: string; connectionName: string; deletedCount: number }[]
  > {
    const configs = await RetentionConfig.findAll({
      where: { createdBy: userId, isActive: true },
      include: [
        { model: Connection, as: "connection", attributes: ["name", "type"] },
      ],
    });

    const results = [];

    for (const config of configs) {
      const retentionDays = (config as any).retentionDays;
      const fileTypes = (config as any).fileTypes || ["*"];
      const connectionId = (config as any).connectionId;
      const connectionName = (config as any).connection?.name || "Unknown";

      // Calculate cutoff date
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      // Build where clause - find old completed backups
      const where: any = {
        connectionId,
        createdBy: userId,
        status: "completed",
        createdAt: { [Op.lt]: cutoffDate },
      };

      // Filter by file types if not wildcard
      if (!fileTypes.includes("*")) {
        where.filename = {
          [Op.or]: fileTypes.map((ext: any) => ({
            [Op.iLike]: `%.${ext}`,
          })),
        };
      }

      const oldBackups = await Backup.findAll({ where });
      let deletedCount = 0;

      for (const backup of oldBackups) {
        try {
          // Delete from MinIO if filePath exists
          if (
            (backup as any).filePath &&
            (backup as any).filePath.startsWith("minio:")
          ) {
            const { deleteMinIOFile } = require("../config/minio");
            const key = (backup as any).filePath.replace("minio:", "");
            await deleteMinIOFile(key);
          }
          // Delete backup record from DB
          await backup.destroy();
          deletedCount++;
        } catch (error) {
          console.error(
            `  ⚠️ Failed to delete backup ${(backup as any).id}:`,
            error,
          );
        }
      }

      // Update last run info
      await (config as any).update({
        lastRunAt: new Date(),
        lastDeletedCount: deletedCount,
      });

      if (deletedCount > 0) {
        results.push({
          configName: (config as any).name,
          connectionName,
          deletedCount,
        });
      }
    }

    return results;
  },
};

export default retentionScheduler;
