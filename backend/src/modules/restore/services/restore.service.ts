import { spawn, execFile, ChildProcess } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import restoreRepository from "../repositories/restore.repository";
import backupRepository from "../../backup/repositories/backup.repository";
import connectionRepository from "../../connection/repositories/connection.repository";
import encryptionService from "../../connection/services/encryption.service";
import { buildRestoreCommand, RestoreCommand } from "../../../utils/restore-command";
import { buildDumpCommand, getDumpFileExtension } from "../../../utils/dump-command";
import { downloadS3ToFile, uploadFileToS3, readFileHead } from "../../../utils/s3-file";
import { DatabaseType } from "../../backup/types/backup.types";
import { maskArgs, safeFileComponent } from "../../../utils/command-safety";
import { withUriPassword } from "../../../utils/mongo-uri";
import { NotFoundError, AppError } from "../../auth/types/auth.types";
import {
  Restore,
  RestoreProgress,
  CreateRestoreDTO,
} from "../types/restore.types";
import notificationService from "../../email/services/notification.service";
import alertService from "../../alert/services/alert.service";

// tar chạy bất đồng bộ — execFileSync chặn event loop suốt lúc nén/giải nén dump lớn
const execFileAsync = promisify(execFile);

const TEMP_DIR = path.join(process.cwd(), "temp_restores");
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// Active restores for progress tracking
interface ActiveRestore {
  status: string;
  progress: number;
  currentStage: string;
  startedAt: number;
  cancelled: boolean;
  proc: ChildProcess | null;
}
const activeRestores = new Map<string, ActiveRestore>();

class RestoreCancelledError extends Error {
  constructor() {
    super("Restore cancelled");
  }
}

// Lỗi dump cho biết DB đích chưa tồn tại (pg / mysql / mssql)
const DB_NOT_FOUND_PATTERN =
  /database "[^"]*" does not exist|Unknown database|Cannot open database|does not exist\. Make sure that the name is entered correctly/i;

/**
 * Restore Service
 * Business logic cho restore operations
 */
const restoreService = {
  async create(dto: CreateRestoreDTO, userId: string): Promise<Restore> {
    // 1. Validate backup exists
    const backup = await backupRepository.findById(dto.backupId, userId);
    if (!backup) {
      throw new NotFoundError("Backup file not found");
    }

    // 2. Validate target connection exists
    const targetConn = await connectionRepository.findById(
      dto.targetConnectionId,
      userId,
    );
    if (!targetConn) {
      throw new NotFoundError("Target connection not found");
    }

    // 3. Validate database name confirmation
    if (dto.confirmDatabaseName !== dto.targetDatabaseName) {
      throw new AppError(
        "Database name confirmation does not match",
        400,
        "CONFIRMATION_MISMATCH",
      );
    }

    // 4. Validate same database type
    const sourceType =
      (backup as any).connectionType || (backup as any).connection?.type;
    if (sourceType !== targetConn.type) {
      throw new AppError(
        `Cannot restore ${sourceType} backup to ${targetConn.type} database`,
        400,
        "TYPE_MISMATCH",
      );
    }

    // 5. Create restore record
    const restore = await restoreRepository.create({
      backupId: dto.backupId,
      backupFilename: backup.filename || "unknown",
      sourceConnectionId: backup.connectionId,
      sourceConnectionName:
        (backup as any).connectionName ||
        (backup as any).connection?.name ||
        "Unknown",
      targetConnectionId: dto.targetConnectionId,
      targetConnectionName: targetConn.name,
      targetDatabaseName: dto.targetDatabaseName,
      createdBy: userId,
    });

    // 6. Start async restore process
    const targetPassword = encryptionService.decrypt(
      targetConn.passwordEncrypted,
      targetConn.encryptionIv,
      targetConn.encryptionTag,
    );
    this.processRestore(restore.id, {
      backupId: dto.backupId,
      backupFilePath: backup.filePath || "",
      backupFilename: backup.filename || "unknown",
      sourceType: sourceType,
      userId,
      targetConnectionId: dto.targetConnectionId,
      targetConnectionName: targetConn.name,
      target: {
        host: targetConn.host,
        port: targetConn.port,
        username: targetConn.username,
        password: targetPassword,
        databaseName: dto.targetDatabaseName,
        type: targetConn.type,
        uri: withUriPassword(targetConn.uri, targetPassword),
      },
    }).catch((err) => {
      console.error(`❌ Restore ${restore.id} crashed:`, err);
    });

    return this.toResponse(restore);
  },

  async processRestore(
    restoreId: string,
    options: {
      backupId: string;
      backupFilePath: string;
      backupFilename: string;
      sourceType: string;
      userId: string;
      targetConnectionId: string;
      targetConnectionName: string;
      target: {
        host: string;
        port: number;
        username: string;
        password: string;
        databaseName: string;
        type: string;
        uri?: string;
      };
    },
  ) {
    const startedAt = Date.now();
    const progressInfo: ActiveRestore = {
      status: "downloading",
      progress: 0,
      currentStage: "Downloading backup file...",
      startedAt,
      cancelled: false,
      proc: null,
    };
    activeRestores.set(restoreId, progressInfo);

    // Mỗi restore có thư mục tạm riêng → không lẫn file giữa các lần restore
    const workDir = path.join(TEMP_DIR, restoreId);
    fs.mkdirSync(workDir, { recursive: true });

    const throwIfCancelled = () => {
      if (progressInfo.cancelled) throw new RestoreCancelledError();
    };

    try {
      // Stage 1: Download from MinIO
      await restoreRepository.updateStatus(restoreId, "downloading", {
        progress: 10,
        currentStage: "Downloading backup file...",
        startedAt: new Date(),
      });
      await restoreRepository.addLog(restoreId, "info", "downloading", "Starting backup file download");

      const localFilePath = await this.downloadBackupFile(restoreId, workDir, options);
      throwIfCancelled();

      // Stage 2: Safety snapshot — bắt buộc thành công trước khi ghi đè DB đích
      progressInfo.status = "creating_safety_snapshot";
      progressInfo.progress = 40;
      progressInfo.currentStage = "Creating safety snapshot...";
      await restoreRepository.updateStatus(restoreId, "creating_safety_snapshot", {
        progress: 40,
        currentStage: "Creating safety snapshot of target database...",
      });
      await restoreRepository.addLog(restoreId, "info", "creating_safety_snapshot", "Creating safety snapshot before restore");

      const snapshot = await this.createSafetySnapshot(restoreId, workDir, options);
      throwIfCancelled();

      // Stage 3: Execute restore
      // Từ đây không cho huỷ nữa (DB đích bị ghi đè dở dang).
      // Kiểm tra + đổi trạng thái trong bộ nhớ trong cùng 1 tick để không lọt lệnh huỷ.
      throwIfCancelled();
      progressInfo.status = "restoring";
      progressInfo.progress = 60;
      progressInfo.currentStage = "Restoring database...";

      await restoreRepository.updateStatus(restoreId, "restoring", {
        progress: 60,
        currentStage: "Restoring database...",
        safetySnapshotCreated: snapshot.created,
        ...(snapshot.backupId ? { safetySnapshotId: snapshot.backupId } : {}),
      });
      await restoreRepository.addLog(restoreId, "info", "restoring", "Starting database restore");

      const restoreCmd: RestoreCommand = buildRestoreCommand({
        type: options.target.type,
        host: options.target.host,
        port: options.target.port,
        username: options.target.username,
        password: options.target.password,
        databaseName: options.target.databaseName,
        filePath: localFilePath,
        uri: options.target.uri,
      });

      await restoreRepository.addLog(
        restoreId,
        "info",
        "restoring",
        `Command: ${restoreCmd.command} ${maskArgs(restoreCmd.args).join(" ")}`,
      );

      try {
        await this.executeCommand(
          restoreCmd.command,
          restoreCmd.args,
          restoreId,
          restoreCmd.env,
          restoreCmd.stdinFile,
        );
      } finally {
        restoreCmd.cleanup?.();
      }
      await restoreRepository.addLog(restoreId, "info", "restoring", "Database restore completed");

      // Complete
      progressInfo.progress = 100;
      progressInfo.currentStage = "Completed";
      await restoreRepository.updateStatus(restoreId, "completed", { progress: 100 });
      await restoreRepository.addLog(restoreId, "info", "completed", "Restore completed successfully");

      // Send success notification
      try {
        const { default: Restore } = await import("../../../database/models/Restore");
        const restore = await Restore.findByPk(restoreId);
        if (restore) {
          await notificationService.notifyRestoreSuccess(
            {
              connectionName: (restore as any).targetConnectionName,
              databaseType: options.sourceType,
              databaseName: (restore as any).targetDatabaseName,
              backupType: "manual",
              completedAt: new Date().toLocaleString(),
            },
            (restore as any).createdBy,
          );
        }
      } catch (notifError) {
        console.error("Notification failed:", notifError);
      }
    } catch (error: any) {
      if (error instanceof RestoreCancelledError) {
        // Trạng thái "cancelled" đã được ghi bởi cancel()
        await restoreRepository
          .addLog(restoreId, "warning", "cancelled", "Restore cancelled by user")
          .catch(() => {});
        return;
      }

      console.error("Restore failed:", error);
      try {
        await restoreRepository.updateStatus(restoreId, "failed", {
          errorMessage: error.message || "Restore failed",
        });
        await restoreRepository.addLog(restoreId, "error", "failed", error.message || "Restore failed");
      } catch (dbError) {
        console.error("Failed to record restore failure:", dbError);
      }

      // Send failure notification
      try {
        const { default: Restore } = await import("../../../database/models/Restore");
        const restore = await Restore.findByPk(restoreId);
        if (restore) {
          await notificationService.notifyRestoreFailure(
            {
              connectionName: (restore as any).targetConnectionName,
              databaseType: options.sourceType,
              databaseName: (restore as any).targetDatabaseName,
              backupType: "manual",
            },
            (restore as any).createdBy,
            error,
          );

          // Create alert for failed restore
          await alertService.create({
            userId: (restore as any).createdBy,
            type: "restore_failed",
            severity: "error",
            title: `Khôi phục thất bại: ${(restore as any).targetDatabaseName}`,
            message: error.message || "Không rõ nguyên nhân",
            restoreId: restore.id,
          });
        }
      } catch (notifError) {
        console.error("Notification failed:", notifError);
      }
    } finally {
      activeRestores.delete(restoreId);
      // Dọn file tạm cho mọi kết quả (thành công / lỗi / huỷ)
      fs.rmSync(workDir, { recursive: true, force: true });
    }
  },

  /**
   * Tải file backup về workDir (stream + verify checksum).
   * MongoDB: giải nén tar.gz và trả về thư mục chứa .bson.
   */
  async downloadBackupFile(
    restoreId: string,
    workDir: string,
    options: { backupId: string; backupFilePath: string; backupFilename: string; sourceType: string },
  ): Promise<string> {
    if (!options.backupFilePath.startsWith("minio:")) {
      if (fs.existsSync(options.backupFilePath)) {
        await restoreRepository.addLog(restoreId, "info", "downloading", "Using local backup file");
        return options.backupFilePath;
      }
      throw new Error("Backup file not found");
    }

    const s3Key = options.backupFilePath.replace("minio:", "");
    // basename: chặn path traversal từ tên file lưu trong DB
    let localFilePath = path.join(workDir, path.basename(options.backupFilename));

    const { size, checksum: actualChecksum } = await downloadS3ToFile(s3Key, localFilePath);

    // Verify checksum if available
    const { default: BackupModel } = await import("../../../database/models/Backup");
    const backup = await BackupModel.findByPk(options.backupId);
    const expectedChecksum = backup ? (backup as any).checksum : null;
    if (expectedChecksum) {
      if (actualChecksum !== expectedChecksum) {
        await restoreRepository.addLog(
          restoreId,
          "error",
          "downloading",
          `Checksum mismatch: expected ${expectedChecksum}, got ${actualChecksum}`,
        );
        throw new AppError(
          `Checksum mismatch: File may be corrupted. Expected ${expectedChecksum}, got ${actualChecksum}`,
          400,
          "CHECKSUM_MISMATCH",
        );
      }
      await restoreRepository.addLog(restoreId, "info", "downloading", `Checksum verified: ${actualChecksum}`);
    }

    await restoreRepository.addLog(restoreId, "info", "downloading", `Downloaded ${size} bytes from MinIO`);

    // For MongoDB: Extract tar.gz to get the dump directory
    // Check by extension OR by gzip magic bytes (for old backups with wrong extension)
    const head = readFileHead(localFilePath, 2);
    const isTarGz =
      options.backupFilename.endsWith(".tar.gz") ||
      (head.length === 2 && head[0] === 0x1f && head[1] === 0x8b);

    if (options.sourceType === "mongodb" && isTarGz) {
      const extractDir = path.join(workDir, "extracted");
      fs.mkdirSync(extractDir, { recursive: true });

      await restoreRepository.addLog(restoreId, "info", "downloading", `Extracting tar.gz: ${path.basename(localFilePath)}`);
      await execFileAsync("tar", ["-xzf", localFilePath, "-C", extractDir]);

      // Find the extracted database directory
      const extractedDirs = fs
        .readdirSync(extractDir)
        .filter((f) => fs.statSync(path.join(extractDir, f)).isDirectory());

      if (extractedDirs.length > 0) {
        let candidate = path.join(extractDir, extractedDirs[0]);
        const inner = fs
          .readdirSync(candidate)
          .filter((f) => fs.statSync(path.join(candidate, f)).isDirectory());
        // nếu bên trong còn 1 folder con (tên db gốc) chứa .bson thì đi tiếp vào đó
        if (
          inner.length > 0 &&
          fs.readdirSync(path.join(candidate, inner[0])).some((f) => f.endsWith(".bson"))
        ) {
          candidate = path.join(candidate, inner[0]);
        }
        localFilePath = candidate;

        const bsonFiles = fs.readdirSync(localFilePath).filter((f) => f.endsWith(".bson"));
        await restoreRepository.addLog(
          restoreId,
          "info",
          "downloading",
          `Using extracted dir with ${bsonFiles.length} collection(s): ${JSON.stringify(bsonFiles)}`,
        );
      }
    }

    return localFilePath;
  },

  /**
   * Tạo safety snapshot của DB đích và lưu thành 1 bản Backup trên MinIO.
   * - Thất bại → throw (restore bị huỷ, KHÔNG ghi đè DB đích).
   * - DB đích chưa tồn tại → không có gì để bảo vệ → bỏ qua (cảnh báo).
   */
  async createSafetySnapshot(
    restoreId: string,
    workDir: string,
    options: {
      userId: string;
      targetConnectionId: string;
      targetConnectionName: string;
      target: { host: string; port: number; username: string; password: string; databaseName: string; type: string; uri?: string };
    },
  ): Promise<{ created: boolean; backupId?: string }> {
    const { target } = options;
    const type = target.type as DatabaseType;
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const baseName = `${safeFileComponent(target.databaseName)}_safety_snapshot_${timestamp}`;
    const outputPath =
      type === "mongodb"
        ? path.join(workDir, baseName)
        : path.join(workDir, `${baseName}${getDumpFileExtension(type)}`);

    const dumpCmd = buildDumpCommand({
      type,
      host: target.host,
      port: target.port,
      username: target.username,
      password: target.password,
      databaseName: target.databaseName,
      outputPath,
      uri: target.uri,
    });

    try {
      await this.executeCommand(dumpCmd.command, dumpCmd.args, restoreId, dumpCmd.env);
    } catch (error: any) {
      if (error instanceof RestoreCancelledError) throw error;
      if (DB_NOT_FOUND_PATTERN.test(error.message || "")) {
        await restoreRepository.addLog(
          restoreId,
          "warning",
          "creating_safety_snapshot",
          `Target database "${target.databaseName}" does not exist yet — no safety snapshot needed`,
        );
        return { created: false };
      }
      throw new Error(`Safety snapshot failed, restore aborted (target database was NOT modified): ${error.message}`);
    } finally {
      dumpCmd.cleanup?.();
    }

    // MongoDB: nén thư mục dump; DB rỗng/không tồn tại → mongodump không tạo thư mục
    let uploadPath = outputPath;
    let filename = path.basename(outputPath);
    if (type === "mongodb") {
      if (!fs.existsSync(outputPath)) {
        await restoreRepository.addLog(
          restoreId,
          "warning",
          "creating_safety_snapshot",
          `Target database "${target.databaseName}" is empty or does not exist — no safety snapshot needed`,
        );
        return { created: false };
      }
      uploadPath = `${outputPath}.tar.gz`;
      filename = `${baseName}.tar.gz`;
      await execFileAsync("tar", ["-czf", uploadPath, "-C", workDir, baseName]);
    }

    // MSSQL: BACKUP DATABASE ghi file trên máy SQL Server; nếu không thấy ở local thì để nguyên ở đó
    if (!fs.existsSync(uploadPath)) {
      await restoreRepository.addLog(
        restoreId,
        "warning",
        "creating_safety_snapshot",
        `Safety snapshot written on database server at ${uploadPath} (not uploaded to MinIO)`,
      );
      return { created: true };
    }

    const s3Key = `safety-snapshots/${type}/${safeFileComponent(target.databaseName)}/${filename}`;
    const snapshotBackup = await backupRepository.create({
      connectionId: options.targetConnectionId,
      connectionName: options.targetConnectionName,
      connectionType: type,
      type: "manual",
      createdBy: options.userId,
    });

    try {
      const { size, checksum } = await uploadFileToS3(uploadPath, s3Key);
      await backupRepository.updateStatus(snapshotBackup.id, "completed", {
        progress: 100,
        filename,
        fileSize: size,
        compressedSize: size,
        filePath: `minio:${s3Key}`,
        checksum,
      });
      await restoreRepository.addLog(
        restoreId,
        "info",
        "creating_safety_snapshot",
        `Safety snapshot saved: ${filename} (${size} bytes) → minio:${s3Key}`,
      );
      return { created: true, backupId: snapshotBackup.id };
    } catch (error: any) {
      await backupRepository
        .updateStatus(snapshotBackup.id, "failed", { errorMessage: error.message } as any)
        .catch(() => {});
      throw new Error(`Safety snapshot upload failed, restore aborted (target database was NOT modified): ${error.message}`);
    }
  },

  executeCommand(
    command: string,
    args: string[],
    restoreId: string,
    extraEnv: Record<string, string>,
    stdinFile?: string,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Không dùng shell: args được truyền nguyên vẹn, tránh command injection
      const proc = spawn(command, args, {
        env: { ...process.env, ...extraEnv },
      });

      // Lưu lại để cancel() có thể kill tiến trình
      const info = activeRestores.get(restoreId);
      if (info) info.proc = proc;

      let stderr = "";
      proc.stderr.on("data", (data) => {
        stderr += data.toString();
      });
      proc.stdout.on("data", (data) => {
        // Log output
        const msg = data.toString().trim();
        if (msg) {
          restoreRepository
            .addLog(restoreId, "debug", "restoring", msg)
            .catch(() => {});
        }
      });

      // Handle stdin piping for MySQL
      if (stdinFile) {
        const fileStream = fs.createReadStream(stdinFile);
        // mysql thoát sớm (sai mật khẩu, lỗi SQL) → EPIPE; bắt lỗi để không crash process
        proc.stdin.on("error", (err) => {
          fileStream.destroy();
          reject(err);
        });
        fileStream.pipe(proc.stdin);
        fileStream.on("error", (err) => {
          proc.stdin.end();
          reject(err);
        });
      }

      proc.on("close", (code) => {
        if (info && info.proc === proc) info.proc = null;
        if (info?.cancelled) reject(new RestoreCancelledError());
        else if (code === 0) resolve();
        else reject(new Error(`Command failed with code ${code}: ${stderr}`));
      });

      proc.on("error", reject);
    });
  },

  async getById(id: string, userId: string): Promise<Restore> {
    const restore = await restoreRepository.findById(id, userId);
    if (!restore) throw new NotFoundError("Restore not found");
    return this.toResponse(restore);
  },

  async getProgress(id: string): Promise<RestoreProgress | null> {
    const info = activeRestores.get(id);
    if (!info) return null;

    const elapsedMs = Date.now() - info.startedAt;
    const estimatedRemainingMs =
      info.progress > 0
        ? Math.floor((elapsedMs / info.progress) * (100 - info.progress))
        : null;

    return {
      restoreId: id,
      status: info.status as any,
      progress: info.progress,
      currentStage: info.currentStage,
      elapsedMs,
      estimatedRemainingMs,
    };
  },

  async getLogs(id: string, userId: string): Promise<any[]> {
    await this.getById(id, userId); // Validate exists
    return restoreRepository.getLogs(id);
  },

  async cancel(id: string, userId: string): Promise<void> {
    const restore = await restoreRepository.findById(id, userId);
    if (!restore) throw new NotFoundError("Restore not found");

    // Ưu tiên trạng thái trong bộ nhớ (đồng bộ) — DB có thể chưa kịp cập nhật "restoring"
    const info = activeRestores.get(id);
    const currentStatus = info ? info.status : restore.status;
    if (
      !["pending", "downloading", "creating_safety_snapshot"].includes(currentStatus)
    ) {
      throw new AppError(
        "Cannot cancel restore in current status",
        400,
        "INVALID_STATUS",
      );
    }

    if (info) {
      info.cancelled = true;
      info.proc?.kill("SIGTERM");
    }
    await restoreRepository.updateStatus(id, "cancelled");
  },

  /** Dải thống kê trang Khôi phục */
  async getStats(userId: string) {
    const rows = await restoreRepository.countByStatus(userId);
    const sum = (statuses: string[]) => rows.filter((r) => statuses.includes(r.status)).reduce((s, r) => s + r.count, 0);
    const completed = sum(["completed"]);
    const failed = sum(["failed"]);
    const finished = completed + failed;
    return {
      total: rows.reduce((s, r) => s + r.count, 0),
      completed,
      failed,
      cancelled: sum(["cancelled"]),
      running: sum(["pending", "downloading", "creating_safety_snapshot", "restoring"]),
      successRate: finished ? Math.round((completed / finished) * 100) : null,
      avgDurationMs: rows.find((r) => r.status === "completed")?.avgDurationMs ?? null,
    };
  },

  async getAll(userId: string, page = 1, limit = 20): Promise<{ items: Restore[]; total: number; page: number; totalPages: number }> {
    const offset = (page - 1) * limit;
    const { items, total } = await restoreRepository.findAll(userId, limit, offset);
    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  },

  toResponse(restore: any): Restore {
    return {
      id: restore.id,
      backupId: restore.backupId,
      backupFilename: restore.backupFilename,
      sourceConnectionId: restore.sourceConnectionId,
      sourceConnectionName: restore.sourceConnectionName,
      targetConnectionId: restore.targetConnectionId,
      targetConnectionName:
        restore.targetConnectionName ||
        restore.targetConnection?.name ||
        "Unknown",
      targetDatabaseName: restore.targetDatabaseName,
      safetySnapshotId: restore.safetySnapshotId,
      safetySnapshotCreated: restore.safetySnapshotCreated,
      status: restore.status,
      progress: restore.progress,
      currentStage: restore.currentStage,
      startedAt: restore.startedAt,
      completedAt: restore.completedAt,
      durationMs: restore.durationMs,
      errorMessage: restore.errorMessage,
      createdBy: restore.createdBy,
      createdAt: restore.createdAt,
      updatedAt: restore.updatedAt,
    };
  },
};

export default restoreService;
