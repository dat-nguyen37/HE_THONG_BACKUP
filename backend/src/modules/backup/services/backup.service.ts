import { spawn, execFile, ChildProcess } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import { deleteMinIOFile } from "../../../config/minio";
import { uploadFileToS3 } from "../../../utils/s3-file";
import backupRepository from "../repositories/backup.repository";
import connectionRepository from "../repositories/connection.repository";
import encryptionService from "../../connection/services/encryption.service";
import { AppError, NotFoundError } from "../../auth/types/auth.types";
import {
  BackupResponse,
  BackupProgress,
  DatabaseType,
} from "../types/backup.types";
import {
  buildDumpCommand,
  getDumpFileExtension,
  formatFileSize,
  formatDuration,
} from "../../../utils/dump-command";
import { safeFileComponent } from "../../../utils/command-safety";
import notificationService from "../../email/services/notification.service";
import alertService from "../../alert/services/alert.service";
import { withUriPassword } from "../../../utils/mongo-uri";

// tar chạy bất đồng bộ — execFileSync chặn event loop suốt lúc nén/giải nén dump lớn
const execFileAsync = promisify(execFile);

/**
 * Backup Service
 * Business logic cho manual backup
 */

const BACKUP_DIR = process.env.BACKUP_DIR || path.join(process.cwd(), "backups");

// Ensure backup directory exists
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// Store active backups for progress tracking
interface ActiveBackup {
  status: string;
  progress: number;
  currentStage: string;
  startedAt: number;
  dumpSize: number | null;
  totalSize: number | null;
  cancelled: boolean;
  proc: ChildProcess | null;
}
const activeBackups = new Map<string, ActiveBackup>();

class BackupCancelledError extends Error {
  constructor() {
    super("Backup cancelled");
  }
}

const backupService = {
  /**
   * Start a manual backup
   */
  async startBackup(
    connectionId: string,
    userId: string,
  ): Promise<BackupResponse> {
    // 1. Get connection
    const connection = await connectionRepository.findById(
      connectionId,
      userId,
    );
    if (!connection) {
      throw new NotFoundError("Connection not found");
    }

    // 2. Create backup record
    const backup = await backupRepository.create({
      connectionId: connection.id,
      connectionName: connection.name,
      connectionType: connection.type,
      type: "manual",
      createdBy: userId,
    });

    // 3. Decrypt password
    const password = encryptionService.decrypt(
      connection.passwordEncrypted,
      connection.encryptionIv,
      connection.encryptionTag,
    );

    // 4. Start async backup process
    this.executeBackup(backup.id, userId, {
      type: connection.type,
      host: connection.host,
      port: connection.port,
      username: connection.username,
      password,
      databaseName: connection.databaseName,
      uri: withUriPassword(connection.uri, password),
    }).catch((err) => {
      console.error(`❌ Backup ${backup.id} crashed:`, err);
    });

    return this.toResponse(backup);
  },

  /**
   * Execute backup (async, runs in background)
   * Dump to temp file → Upload to MinIO → Delete temp file
   */
  async executeBackup(
    backupId: string,
    userId: string,
    connInfo: {
      type: DatabaseType;
      host: string;
      port: number;
      username: string;
      password: string;
      databaseName: string;
      uri?: string;
    },
  ) {
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, 19) +
      // Gắn 8 ký tự đầu của backupId → 2 backup cùng DB trong cùng 1 giây không ghi đè nhau trên S3
      `_${backupId.slice(0, 8)}`;
    // Tên DB do người dùng nhập → làm sạch trước khi dùng trong đường dẫn file / S3 key
    const safeDbName = safeFileComponent(connInfo.databaseName);
    // For MongoDB, final file is tar.gz
    const filename = connInfo.type === "mongodb"
      ? `${safeDbName}_${timestamp}.tar.gz`
      : `${safeDbName}_${timestamp}${getDumpFileExtension(connInfo.type)}`;
    // For MongoDB, --out needs a directory path (no extension)
    const tempFilePath = connInfo.type === "mongodb"
      ? path.join(BACKUP_DIR, `${safeDbName}_${timestamp}`)
      : path.join(BACKUP_DIR, filename);
    const s3Key = `${connInfo.type}/${safeDbName}/${filename}`;

    // Initialize progress tracking
    const progressInfo: ActiveBackup = {
      status: "dumping",
      progress: 0,
      currentStage: "Connecting to database...",
      startedAt: Date.now(),
      dumpSize: null,
      totalSize: null,
      cancelled: false,
      proc: null,
    };
    activeBackups.set(backupId, progressInfo);
    const throwIfCancelled = () => {
      if (progressInfo.cancelled) throw new BackupCancelledError();
    };
    // MongoDB: tempFilePath là thư mục dump, file upload là .tar.gz
    const tarPath = `${tempFilePath}.tar.gz`;

    try {
      // Update status to dumping
      await backupRepository.updateStatus(backupId, "dumping", { filename });

      // Build dump command
      const { command, args, env, cleanup } = buildDumpCommand({
        ...connInfo,
        outputPath: tempFilePath,
      });
      // Execute dump (cleanup: xoá file tạm chứa mật khẩu ngay khi lệnh kết thúc)
      try {
        await backupService.executeCommand(command, args, backupId, env);
      } finally {
        cleanup?.();
      }
      throwIfCancelled();

      // Get file size - for MongoDB it's a directory, need to tar.gz it first
      let uploadFilePath = tempFilePath;
      if (connInfo.type === "mongodb") {
        // mongodump --out=<path> creates <path>/<databaseName>/ directory
        // tempFilePath for MongoDB is already a directory path (no extension)
        const dumpDirName = path.basename(tempFilePath);
        await execFileAsync("tar", ["-czf", tarPath, "-C", BACKUP_DIR, dumpDirName]);
        uploadFilePath = tarPath;
        console.log(`📦 Compressed MongoDB dump: ${tarPath}`);
      }

      const stats = fs.statSync(uploadFilePath);
      const fileSize = stats.size;

      // Update progress to uploading
      throwIfCancelled();
      progressInfo.status = "uploading";
      progressInfo.progress = 70;
      progressInfo.currentStage = "Uploading to MinIO...";
      progressInfo.dumpSize = fileSize;

      await backupRepository.updateStatus(backupId, "uploading", {
        progress: 70,
        fileSize,
      });

      // Upload to MinIO (stream, tính SHA256 không nạp cả file vào RAM)
      const { checksum } = await uploadFileToS3(uploadFilePath, s3Key);
      console.log(`✅ Uploaded to MinIO: ${s3Key} (checksum ${checksum})`);

      // Bị huỷ trong lúc upload → xoá object vừa upload.
      // Kiểm tra + đổi trạng thái trong cùng 1 tick để cancelBackup() không lọt vào giữa.
      if (progressInfo.cancelled) {
        await deleteMinIOFile(s3Key).catch(() => {});
        throw new BackupCancelledError();
      }
      progressInfo.status = "completed";

      // Complete
      await backupRepository.updateStatus(backupId, "completed", {
        progress: 100,
        compressedSize: fileSize,
        filePath: `minio:${s3Key}`,
        checksum,
      });

      // Send success notification
      try {
        const backup = await backupRepository.findById(backupId, userId);
        if (backup) {
          await notificationService.notifyBackupSuccess(
            {
              connectionName: (backup as any).connectionName,
              databaseType: (backup as any).connectionType,
              databaseName: (backup as any).connectionName,
              backupType: "manual",
              filename,
              fileSize: formatFileSize(fileSize),
              duration: formatDuration(Date.now() - activeBackups.get(backupId)!.startedAt),
              completedAt: new Date().toLocaleString(),
            },
            userId,
          );
        }
      } catch (notifError) {
        console.error("Notification failed:", notifError);
      }

      // Auto-execute retention policy after backup
      try {
        const retentionService = (await import("../../file/services/retention.service")).default;
        const backup = await backupRepository.findById(backupId, userId);
        if (backup) {
          const results = await retentionService.executeRetention(
            (backup as any).createdBy,
          );
          if (results.length > 0) {
            console.log(
              `🧹 Retention applied: ${results.map((r: any) => `${r.deletedCount} files from ${r.connectionName}`).join(", ")}`,
            );
          }
        }
      } catch (retentionError) {
        console.error("Retention execution failed:", retentionError);
      }

    } catch (error: any) {
      if (error instanceof BackupCancelledError) {
        // Trạng thái "cancelled" đã được ghi bởi cancelBackup()
        console.log(`⏹️ Backup ${backupId} cancelled`);
        return;
      }

      console.error("Backup failed:", error);

      try {
        await backupRepository.updateStatus(backupId, "failed", {
          errorMessage: error.message || "Backup failed",
          errorStack: error.stack || null,
        });
      } catch (dbError) {
        console.error("Failed to record backup failure:", dbError);
      }

      // Send failure notification
      try {
        const backup = await backupRepository.findById(backupId, userId);
        if (backup) {
          await notificationService.notifyBackupFailure(
            {
              connectionName: (backup as any).connectionName,
              databaseType: (backup as any).connectionType,
              databaseName: "unknown",
              backupType: "manual",
            },
            userId,
            error,
          );

          // Create alert for failed backup
          await alertService.create({
            userId,
            type: "backup_failed",
            severity: "error",
            title: `Sao lưu thất bại: ${(backup as any).connectionName}`,
            message: error.message || "Không rõ nguyên nhân",
            connectionId: (backup as any).connectionId,
            backupId: backup.id,
          });
        }
      } catch (notifError) {
        console.error("Notification failed:", notifError);
      }
    } finally {
      activeBackups.delete(backupId);
      // Dọn file tạm cho mọi kết quả (thành công / lỗi / huỷ)
      fs.rmSync(tempFilePath, { recursive: true, force: true });
      fs.rmSync(tarPath, { force: true });
    }
  },

  /**
   * Execute a shell command
   */
  executeCommand(
    command: string,
    args: string[],
    backupId: string,
    extraEnv: Record<string, string>,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Không dùng shell: args được truyền nguyên vẹn, tránh command injection
      const proc = spawn(command, args, {
        env: {
          ...process.env,
          ...extraEnv,
        },
      });

      // Lưu lại để cancelBackup() có thể kill tiến trình
      const info = activeBackups.get(backupId);
      if (info) info.proc = proc;

      let stderr = "";

      proc.stderr.on("data", (data) => {
        stderr += data.toString();
        // Parse progress from stderr if available
        const progressMatch = data.toString().match(/(\d+)%/);
        if (progressMatch) {
          const progress = parseInt(progressMatch[1]);
          const progressInfo = activeBackups.get(backupId);
          if (progressInfo) {
            progressInfo.progress = Math.min(progress, 60); // Dump is 0-60%
            progressInfo.currentStage = "Dumping data...";
          }
        }
      });

      proc.on("close", (code) => {
        if (info && info.proc === proc) info.proc = null;
        if (info?.cancelled) {
          reject(new BackupCancelledError());
        } else if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Dump command failed with code ${code}: ${stderr}`));
        }
      });

      proc.on("error", (error) => {
        reject(error);
      });
    });
  },

  /**
   * Cancel a running backup
   */
  async cancelBackup(backupId: string, userId: string): Promise<void> {
    const backup = await backupRepository.findById(backupId, userId);
    if (!backup) {
      throw new NotFoundError("Backup not found");
    }

    if (
      !["pending", "dumping", "compressing", "uploading"].includes(
        backup.status,
      )
    ) {
      throw new AppError(
        "Cannot cancel backup in current status",
        400,
        "INVALID_STATUS",
      );
    }

    // Đánh dấu huỷ + kill tiến trình dump; executeBackup tự dọn file tạm
    const info = activeBackups.get(backupId);
    if (info?.status === "completed") {
      throw new AppError("Backup already completed", 400, "INVALID_STATUS");
    }
    if (info) {
      info.cancelled = true;
      info.proc?.kill("SIGTERM");
    }
    await backupRepository.updateStatus(backupId, "cancelled");
  },

  /**
   * Get backup progress
   */
  getProgress(backupId: string): BackupProgress | null {
    const info = activeBackups.get(backupId);
    if (!info) return null;

    const elapsedMs = Date.now() - info.startedAt;
    const estimatedRemainingMs =
      info.progress > 0
        ? Math.floor((elapsedMs / info.progress) * (100 - info.progress))
        : null;

    return {
      backupId,
      status: info.status as any,
      progress: info.progress,
      currentStage: info.currentStage,
      elapsedMs,
      estimatedRemainingMs,
      dumpSize: info.dumpSize,
      totalSize: info.totalSize,
    };
  },

  /**
   * Get all backups for user
   */
  async getAll(
    userId: string,
    page = 1,
    limit = 20,
    filters: { connectionId?: string; status?: string; search?: string } = {},
  ): Promise<{ items: BackupResponse[]; total: number; page: number; totalPages: number }> {
    const offset = (page - 1) * limit;
    const { rows, count } = await backupRepository.findAndCount(userId, filters, limit, offset);
    return {
      items: rows.map((b) => this.toResponse(b)),
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    };
  },

  /**
   * Get backup by ID
   */
  async getById(id: string, userId: string): Promise<BackupResponse> {
    const backup = await backupRepository.findById(id, userId);
    if (!backup) {
      throw new NotFoundError("Backup not found");
    }
    return this.toResponse(backup);
  },

  /**
   * Get recent backups for a connection
   */
  async getRecentByConnection(
    connectionId: string,
    userId: string,
  ): Promise<BackupResponse[]> {
    const backups = await backupRepository.findByConnectionId(
      connectionId,
      userId,
      10,
    );
    return backups.map(this.toResponse);
  },

  /**
   * Get backup stats
   */
  async getStats(userId: string) {
    return backupRepository.getStats(userId);
  },

  /**
   * Convert model to response
   */
  toResponse(backup: any): BackupResponse {
    return {
      id: backup.id,
      connectionId: backup.connectionId,
      connectionName: backup.connectionName,
      connectionType: backup.connectionType,
      type: backup.type,
      status: backup.status,
      progress: backup.progress,
      filename: backup.filename,
      fileSize: backup.fileSize,
      compressedSize: backup.compressedSize,
      checksum: backup.checksum,
      startedAt: backup.startedAt,
      completedAt: backup.completedAt,
      durationMs: backup.durationMs,
      errorMessage: backup.errorMessage,
      createdBy: backup.createdBy,
      createdAt: backup.createdAt,
    };
  },
};

export default backupService;
