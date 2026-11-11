import scheduleRepository from "../repositories/schedule.repository";
import connectionRepository from "../repositories/connection.repository";
import backupRepository from "../repositories/backup.repository";
import encryptionService from "../../connection/services/encryption.service";
import { getNextRunTime } from "./cron.service";
import { planRetry, RETRY_DELAYS_MIN } from "./schedule-retry";
import { AppError } from "../../auth/types/auth.types";
import { spawn, execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import { uploadFileToS3 } from "../../../utils/s3-file";
import {
  buildDumpCommand,
  getDumpFileExtension,
} from "../../../utils/dump-command";
import { safeFileComponent } from "../../../utils/command-safety";
import notificationService from "../../email/services/notification.service";
import alertService from "../../alert/services/alert.service";
import filesyncJobService from "../../filesync/services/filesync-job.service";
import { withUriPassword } from "../../../utils/mongo-uri";

// tar chạy bất đồng bộ — execFileSync chặn event loop suốt lúc nén/giải nén dump lớn
const execFileAsync = promisify(execFile);

const BACKUP_DIR =
  process.env.BACKUP_DIR || path.join(process.cwd(), "backups");

// Ensure backup directory exists
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// Store active scheduled backups for progress tracking
const activeScheduledBackups = new Map<string, boolean>();

/** Cập nhật nextRunAt sang kỳ tiếp theo ngay khi bắt đầu chạy để UI không báo "quá hạn" trong lúc đang thực thi */
async function advanceNextRunAt(schedule: any): Promise<void> {
  try {
    const nextRun = getNextRunTime(schedule.cronExpression, new Date(Date.now() + 1000), schedule.timezone);
    if (nextRun) {
      await scheduleRepository.update(schedule.id, schedule.createdBy, { nextRunAt: nextRun });
    }
  } catch (err) {
    console.warn(`⚠️ Không thể cập nhật nextRunAt khi bắt đầu lịch ${schedule.id}:`, err);
  }
}

/** Trễ quá ngưỡng này so với nextRunAt → coi là lỡ lượt (backend ngừng/quá tải lúc đến giờ) */
const MISSED_RUN_GRACE_MS = 5 * 60 * 1000;

/**
 * Scheduler Service
 * Background scheduler để chạy backup theo lịch
 * Chạy mỗi phút, kiểm tra schedule nào đến hạn
 */
const schedulerService = {
  intervalId: null as NodeJS.Timeout | null,

  /**
   * Start the scheduler
   * Chạy mỗi 60 giây để kiểm tra schedule
   */
  start(): void {
    console.log("⏰ Starting backup scheduler...");

    // Run immediately on start
    this.checkAndExecuteDueSchedules().catch((err) => {
      console.error("❌ Scheduler initial check failed:", err);
    });

    // Then run every 60 seconds
    this.intervalId = setInterval(() => {
      this.checkAndExecuteDueSchedules().catch((err) => {
        console.error("❌ Scheduler check failed:", err);
      });
    }, 60_000);

    console.log("✅ Backup scheduler started (checking every 60 seconds)");
  },

  /**
   * Stop the scheduler
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("⏹️ Backup scheduler stopped");
    }
  },

  /**
   * Check for due schedules and execute them
   */
  async checkAndExecuteDueSchedules(): Promise<void> {
    try {
      const dueSchedules = await scheduleRepository.findActiveSchedules();
      const now = new Date();

      for (const schedule of dueSchedules) {
        if (!schedule.nextRunAt) continue;

        const nextRunAt = new Date(schedule.nextRunAt);
        if (nextRunAt <= now) {
          // Check if this schedule is already being executed
          if (activeScheduledBackups.has(schedule.id)) {
            console.log(
              `⏭️ Schedule "${schedule.name}" (${schedule.id}) already running, skipping`,
            );
            continue;
          }

          console.log(
            `🚀 Executing scheduled: "${schedule.name}" (${schedule.id}) type=${schedule.type}`,
          );

          const lateMs = now.getTime() - nextRunAt.getTime();
          if (lateMs > MISSED_RUN_GRACE_MS && schedule.createdBy) {
            console.log(`⏰ Lịch "${schedule.name}" lỡ lượt ${nextRunAt.toISOString()} (trễ ${Math.round(lateMs / 60000)} phút) — chạy bù`);
            // Fire-and-forget: lỗi gửi email không ảnh hưởng lượt chạy bù
            notificationService
              .notifyScheduleMissed(
                { scheduleName: schedule.name, scheduledAt: nextRunAt, delayMinutes: Math.round(lateMs / 60000) },
                schedule.createdBy,
              )
              .catch(() => {});
          }

          // Check type and execute accordingly
          if (schedule.type === "file") {
            this.executeFileSync(schedule).catch((err) => {
              console.error(`❌ File sync failed for "${schedule.name}":`, err);
            });
          } else {
            this.executeScheduledBackup(schedule).catch((err) => {
              console.error(
                `❌ Scheduled backup failed for "${schedule.name}":`,
                err,
              );
            });
          }
        }
      }
    } catch (error) {
      console.error("❌ Error checking due schedules:", error);
    }
  },

  /**
   * Execute a scheduled backup
   */
  async executeScheduledBackup(schedule: any): Promise<void> {
    const scheduleId = schedule.id;

    // Kiểm tra loại lịch
    if (schedule.type === "file" && schedule.filesyncJobId) {
      // Lịch chạy cho file sync
      console.log(`📁 Executing file sync schedule: "${schedule.name}"`);
      await this.executeFileSync(schedule);
      return;
    }

    // Lịch chạy cho DB backup
    const connection = schedule.connection;

    if (!connection) {
      console.error(`❌ Schedule "${schedule.name}" has no connection`);
      await this.updateScheduleFailure(scheduleId, "Lịch không còn kết nối CSDL (kết nối đã bị xoá?)", undefined, null, false);
      return;
    }

    // Mark as running & chuyển nextRunAt sang lượt kế tiếp ngay khi bắt đầu
    activeScheduledBackups.set(scheduleId, true);
    await advanceNextRunAt(schedule);

    // Khai báo backupId ngoài try để catch block có thể access và update status
    let backupId: string | null = null;
    // Đường dẫn file/thư mục dump tạm — dọn trong finally
    let tempFilePath: string | null = null;

    try {
      // 1. Decrypt password
      const password = encryptionService.decrypt(
        connection.passwordEncrypted,
        connection.encryptionIv,
        connection.encryptionTag,
      );

      // 2. Create backup record
      const backup = await backupRepository.create({
        connectionId: schedule.connectionId,
        connectionName: connection.name,
        connectionType: connection.type,
        type: "scheduled",
        createdBy: schedule.createdBy,
      });
      backupId = backup.id;

      // 3. Execute backup
      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, "-")
        .slice(0, 19) +
        // Gắn 8 ký tự đầu của backupId → 2 backup cùng DB trong cùng 1 giây không ghi đè nhau trên S3
        `_${backupId.slice(0, 8)}`;
      // Tên DB do người dùng nhập → làm sạch trước khi dùng trong đường dẫn file / S3 key
      const safeDbName = safeFileComponent(connection.databaseName);
      // For MongoDB, final file is tar.gz
      const filename =
        connection.type === "mongodb"
          ? `${safeDbName}_${timestamp}.tar.gz`
          : `${safeDbName}_${timestamp}${getDumpFileExtension(connection.type)}`;
      tempFilePath =
        connection.type === "mongodb"
          ? path.join(BACKUP_DIR, `${safeDbName}_${timestamp}`)
          : path.join(BACKUP_DIR, filename);
      const s3Key = `${connection.type}/${safeDbName}/${filename}`;

      // Update status to dumping
      await backupRepository.updateStatus(backupId, "dumping", { filename });

      // Build dump command
      const { command, args, env, cleanup } = buildDumpCommand({
        type: connection.type,
        host: connection.host,
        port: connection.port,
        username: connection.username,
        password,
        databaseName: connection.databaseName,
        outputPath: tempFilePath,
        uri: withUriPassword(connection.uri, password),
      });

      // Execute dump (dùng schedulerService thay vì this để tránh this-binding issue)
      try {
        await schedulerService.executeCommand(command, args, env);
      } finally {
        cleanup?.();
      }

      // Get file size
      let uploadFilePath = tempFilePath;
      if (connection.type === "mongodb") {
        const tarPath = `${tempFilePath}.tar.gz`;
        const dumpDirName = path.basename(tempFilePath);
        await execFileAsync("tar", ["-czf", tarPath, "-C", BACKUP_DIR, dumpDirName]);
        uploadFilePath = tarPath;
        console.log(`📦 Compressed MongoDB dump: ${tarPath}`);
      }

      const stats = fs.statSync(uploadFilePath);
      const fileSize = stats.size;

      // Update progress to uploading
      await backupRepository.updateStatus(backupId, "uploading", {
        progress: 70,
        fileSize,
      });

      // Upload to MinIO (stream, tính SHA256 không nạp cả file vào RAM)
      const { checksum } = await uploadFileToS3(uploadFilePath, s3Key);
      console.log(`✅ Uploaded to MinIO: ${s3Key} (checksum ${checksum})`);

      // Complete - update backup record
      await backupRepository.updateStatus(backupId, "completed", {
        progress: 100,
        compressedSize: fileSize,
        filePath: `minio:${s3Key}`,
        checksum,
      });

      // 4. Update schedule: nextRunAt, lastRunAt, lastRunStatus
      const nextRunAt = getNextRunTime(schedule.cronExpression, new Date(), schedule.timezone);
      await scheduleRepository.update(scheduleId, schedule.createdBy, {
        lastRunAt: new Date(),
        lastRunStatus: "completed",
        nextRunAt,
        consecutiveFailures: 0,
        retryAttempt: 0,
        lastErrorMessage: null,
      });

      console.log(`✅ Scheduled backup completed: "${schedule.name}"${schedule.retryAttempt ? ` (sau ${schedule.retryAttempt} lần thử lại)` : ""}`);

      // Send success notification
      try {
        await notificationService.notifyBackupSuccess(
          {
            connectionName: connection.name,
            databaseType: connection.type,
            databaseName: connection.databaseName,
            backupType: "scheduled",
            filename,
            completedAt: new Date().toLocaleString(),
          },
          schedule.createdBy,
        );
      } catch (notifError) {
        console.error("Notification failed:", notifError);
      }
    } catch (error: any) {
      console.error(`❌ Scheduled backup failed: "${schedule.name}"`, error);

      // FIX: Update backup record sang "failed" để frontend hiển thị đúng trạng thái.
      // Trước đây chỉ update schedule, backup record vẫn còn ở "uploading"/"dumping"
      // khiến frontend poll mãi không dừng.
      if (backupId) {
        try {
          await backupRepository.updateStatus(backupId, "failed", {
            errorMessage: error.message || "Scheduled backup failed",
            errorStack: error.stack || null,
          });
        } catch (updateErr) {
          console.error("Failed to update backup status to failed:", updateErr);
        }
      }

      await this.updateScheduleFailure(
        scheduleId,
        error.message || "Unknown error",
        schedule.createdBy,
        backupId,
      );
    } finally {
      activeScheduledBackups.delete(scheduleId);
      // Dọn file tạm cho mọi kết quả (thành công / lỗi)
      if (tempFilePath) {
        fs.rmSync(tempFilePath, { recursive: true, force: true });
        fs.rmSync(`${tempFilePath}.tar.gz`, { force: true });
      }
    }
  },

  /**
   * Execute file sync schedule
   */
  async executeFileSync(schedule: any): Promise<void> {
    const scheduleId = schedule.id;
    activeScheduledBackups.set(scheduleId, true);
    await advanceNextRunAt(schedule);

    console.log(
      `📁 executeFileSync - scheduleId: ${scheduleId}, filesyncJobId: ${schedule.filesyncJobId}, type: ${schedule.type}`,
    );

    try {
      // Import filesync engine service
      const { default: filesyncEngineService } =
        await import("../../filesync/services/filesync-engine.service");

      // Get job config
      const { default: filesyncJobRepository } =
        await import("../../filesync/repositories/filesync-job.repository");

      if (!schedule.filesyncJobId) {
        console.error(
          `❌ File sync job ID is undefined for schedule: ${scheduleId}`,
        );
        await this.updateScheduleFailure(scheduleId, "Lịch không gắn với tác vụ đồng bộ nào", undefined, null, false);
        return;
      }

      // Chỉ chạy job thuộc chủ của lịch
      const job = await filesyncJobService.getById(
        schedule.filesyncJobId,
        schedule.createdBy,
      );

      if (!job) {
        console.error(`❌ File sync job not found: ${schedule.filesyncJobId}`);
        await this.updateScheduleFailure(scheduleId, "Không tìm thấy tác vụ đồng bộ (đã bị xoá?)", undefined, null, false);
        return;
      }

      // Job đã bị tắt → bỏ qua lần chạy này nhưng vẫn tính lịch kế tiếp
      if (!job.is_active) {
        console.log(`⏭️ File sync job "${job.name}" đang tắt, bỏ qua`);
        await this.updateScheduleSuccess(scheduleId, "skipped");
        return;
      }

      console.log(`📁 Running file sync: "${job.name}"`);
      const result = await filesyncEngineService.runJobSync(
        job,
        schedule.createdBy,
      );

      // Update schedule
      await this.updateScheduleSuccess(
        scheduleId,
        result.status === "completed" ? "completed" : "failed",
      );

      // Update job status
      await filesyncJobRepository.update(
        schedule.filesyncJobId,
        schedule.createdBy,
        {
          lastRunAt: new Date(),
          lastStatus: result.status,
          lastLogs: result.logs,
        },
      );

      console.log(
        `✅ File sync completed: ${result.successFiles}/${result.totalFiles} files`,
      );
    } catch (error: any) {
      console.error(`❌ File sync failed for "${schedule.name}":`, error);
      await this.updateScheduleFailure(scheduleId, error.message);
    } finally {
      activeScheduledBackups.delete(scheduleId);
    }
  },

  /**
   * Update schedule success
   */
  async updateScheduleSuccess(
    scheduleId: string,
    status: string,
  ): Promise<void> {
    try {
      const { default: BackupSchedule } =
        await import("../../../database/models/BackupSchedule");
      const schedule = await BackupSchedule.findByPk(scheduleId);
      if (!schedule) return;

      const nextRunAt = getNextRunTime(schedule.cronExpression, new Date(), schedule.timezone);

      await scheduleRepository.update(scheduleId, schedule.createdBy, {
        lastRunAt: new Date(),
        lastRunStatus: status,
        nextRunAt,
        consecutiveFailures: 0,
        retryAttempt: 0,
        lastErrorMessage: null,
      });
    } catch (error) {
      console.error("Error updating schedule success:", error);
    }
  },

  /**
   * Update schedule failure
   */
  async updateScheduleFailure(
    scheduleId: string,
    errorMessage: string,
    createdBy?: string,
    backupId?: string | null,
    /** false = lỗi cấu hình (thiếu kết nối/tác vụ) — thử lại cũng vô ích */
    retryable = true,
  ): Promise<void> {
    try {
      // If createdBy not provided, we need to find it from the schedule
      let userId = createdBy;
      if (!userId) {
        // Find schedule without userId filter (for scheduled backups)
        const { default: BackupSchedule } =
          await import("../../../database/models/BackupSchedule");
        const schedule = await BackupSchedule.findByPk(scheduleId);
        if (!schedule) return;
        userId = schedule.createdBy;
      }

      // Get current schedule to increment consecutiveFailures
      const schedule = await scheduleRepository.findById(scheduleId, userId);
      if (!schedule) return;

      const consecutiveFailures = (schedule.consecutiveFailures || 0) + 1;
      const now = new Date();
      const nextCronRun = getNextRunTime(schedule.cronExpression, now, schedule.timezone);
      const plan = planRetry(schedule.retryAttempt || 0, now, nextCronRun, retryable);

      await scheduleRepository.update(scheduleId, userId, {
        lastRunAt: now,
        lastRunStatus: "failed",
        nextRunAt: plan.nextRunAt,
        consecutiveFailures,
        retryAttempt: plan.retryAttempt,
        lastErrorMessage: errorMessage,
      });

      // Còn lượt thử lại → chưa báo (tránh dồn email/cảnh báo); chỉ báo khi hết lượt
      if (plan.retry) {
        console.log(
          `🔁 Lịch "${schedule.name}" lỗi, thử lại lần ${plan.retryAttempt}/${RETRY_DELAYS_MIN.length} lúc ${plan.nextRunAt?.toISOString()}: ${errorMessage}`,
        );
        return;
      }
      const attempts = schedule.retryAttempt || 0;
      const failureText = attempts > 0 ? `${errorMessage} (đã thử lại ${attempts} lần)` : errorMessage;

      // Send failure notification
      try {
        const connection = (schedule as any).connection;
        if (connection) {
          await notificationService.notifyBackupFailure(
            {
              connectionName: connection.name,
              databaseType: connection.type,
              databaseName: connection.databaseName,
              backupType: "scheduled",
            },
            userId,
            new Error(failureText),
          );
        }
      } catch (notifError) {
        console.error("Notification failed:", notifError);
      }

      // Cảnh báo trong app — sao lưu theo lịch chạy khi không ai theo dõi nên càng cần báo
      // (trước đây chỉ sao lưu thủ công mới tạo cảnh báo)
      try {
        const connection = (schedule as any).connection;
        await alertService.create({
          userId,
          type: "backup_failed",
          severity: "error",
          title: `Sao lưu theo lịch thất bại: ${connection?.name ?? schedule.name}`,
          message:
            consecutiveFailures > 1 && attempts === 0
              ? `${failureText} (lỗi ${consecutiveFailures} lần liên tiếp)`
              : failureText,
          connectionId: schedule.connectionId ?? undefined,
          backupId: backupId ?? undefined,
        });
      } catch (alertError) {
        console.error("Create alert failed:", alertError);
      }
    } catch (error) {
      console.error("Error updating schedule failure:", error);
    }
  },

  /**
   * Execute command (same as backup.service.ts)
   */
  executeCommand(
    command: string,
    args: string[],
    extraEnv: Record<string, string>,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Không dùng shell: args được truyền nguyên vẹn, tránh command injection
      const child = spawn(command, args, {
        stdio: ["ignore", "pipe", "pipe"],
        env: {
          ...process.env,
          ...extraEnv,
        },
      });

      let stderr = "";

      child.stderr?.on("data", (data) => {
        stderr += data.toString();
      });

      child.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Command failed with code ${code}: ${stderr}`));
        }
      });

      child.on("error", (error) => {
        reject(error);
      });
    });
  },

  isScheduleRunning(scheduleId: string): boolean {
    return activeScheduledBackups.has(scheduleId);
  },
};

export default schedulerService;
