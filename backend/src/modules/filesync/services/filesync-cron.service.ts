import filesyncScheduleRepository from '../repositories/filesync-schedule.repository';
import filesyncEngineService from './filesync-engine.service';
import { CronExpressionParser } from 'cron-parser';

// Store active sync jobs for tracking
const activeSyncJobs = new Map<string, boolean>();

/**
 * FileSync Scheduler Service
 * Background scheduler để chạy sync theo lịch
 * Chạy mỗi 60 giây, kiểm tra schedule nào đến hạn
 */
const filesyncCronService = {
  intervalId: null as NodeJS.Timeout | null,

  /**
   * Start the scheduler
   */
  start(): void {
    console.log("⏰ Starting FileSync scheduler...");

    // Run immediately on start
    this.checkAndExecuteDueSchedules().catch((err) => {
      console.error("❌ FileSync scheduler initial check failed:", err);
    });

    // Then run every 60 seconds
    this.intervalId = setInterval(() => {
      this.checkAndExecuteDueSchedules().catch((err) => {
        console.error("❌ FileSync scheduler check failed:", err);
      });
    }, 60_000);

    console.log("✅ FileSync scheduler started (checking every 60 seconds)");
  },

  /**
   * Stop the scheduler
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("⏹️ FileSync scheduler stopped");
    }
  },

  /**
   * Check for due schedules and execute them
   */
  async checkAndExecuteDueSchedules(): Promise<void> {
    try {
      const dueSchedules = await filesyncScheduleRepository.findActiveSchedules();
      const now = new Date();

      for (const schedule of dueSchedules) {
        if (!schedule.nextRunAt) continue;

        const nextRunAt = new Date(schedule.nextRunAt);
        if (nextRunAt <= now) {
          // Check if this schedule is already being executed
          if (activeSyncJobs.has(schedule.id)) {
            console.log(
              `⏭️ FileSync schedule (${schedule.id}) already running, skipping`
            );
            continue;
          }

          console.log(
            `🚀 Executing FileSync schedule: ${schedule.id}`
          );
          this.executeScheduledSync(schedule).catch((err) => {
            console.error(
              `❌ FileSync schedule failed (${schedule.id}):`,
              err
            );
          });
        }
      }
    } catch (error) {
      console.error("❌ Error checking FileSync schedules:", error);
    }
  },

  /**
   * Execute a scheduled sync
   */
  async executeScheduledSync(schedule: any): Promise<void> {
    const scheduleId = schedule.id;

    // Mark as running
    activeSyncJobs.set(scheduleId, true);

    try {
      // Run sync engine
      const result = await filesyncEngineService.runSync({
        destinationId: schedule.destinationId,
        userId: schedule.createdBy,
        retryFailed: true,
      });

      console.log(
        `✅ FileSync completed for schedule ${scheduleId}: ` +
        `${result.successFiles}/${result.totalFiles} files synced`
      );

      // Update schedule last run time
      const nextRunAt = this.calculateNextRun(schedule.cronExpression);
      await filesyncScheduleRepository.update(scheduleId, schedule.createdBy, {
        lastRunAt: new Date(),
        nextRunAt,
      });
    } catch (error: any) {
      console.error(
        `❌ FileSync failed for schedule ${scheduleId}:`,
        error.message
      );
    } finally {
      // Remove from active jobs
      activeSyncJobs.delete(scheduleId);
    }
  },

  /**
   * Calculate next run time from cron expression
   */
  calculateNextRun(cronExpression: string): Date {
    try {
      const interval = CronExpressionParser.parse(cronExpression);
      return interval.next().toDate();
    } catch (error) {
      // Default to 1 hour from now if cron is invalid
      return new Date(Date.now() + 60 * 60 * 1000);
    }
  },

  /**
   * Get scheduler status
   */
  getStatus(): { running: boolean; activeJobs: string[] } {
    return {
      running: this.intervalId !== null,
      activeJobs: Array.from(activeSyncJobs.keys()),
    };
  },
};

export default filesyncCronService;
