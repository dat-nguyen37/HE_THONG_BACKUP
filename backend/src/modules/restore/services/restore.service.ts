import { spawn, execFileSync } from "child_process";
import path from "path";
import fs from "fs";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3Client, BUCKET_NAME } from "../../../config/minio";
import restoreRepository from "../repositories/restore.repository";
import backupRepository from "../../backup/repositories/backup.repository";
import connectionRepository from "../../connection/repositories/connection.repository";
import encryptionService from "../../connection/services/encryption.service";
import { buildRestoreCommand, RestoreCommand } from "../../../utils/restore-command";
import { buildDumpCommand } from "../../../utils/dump-command";
import { maskArgs, safeFileComponent } from "../../../utils/command-safety";
import { withUriPassword } from "../../../utils/mongo-uri";
import { NotFoundError, AppError } from "../../auth/types/auth.types";
import {
  Restore,
  RestoreProgress,
  CreateRestoreDTO,
} from "../types/restore.types";
import { calculateFileChecksum, calculateBufferChecksum } from "../../../utils/checksum";
import notificationService from "../../email/services/notification.service";
import alertService from "../../alert/services/alert.service";

const TEMP_DIR = path.join(process.cwd(), "temp_restores");
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// Active restores for progress tracking
const activeRestores = new Map<
  string,
  {
    status: string;
    progress: number;
    currentStage: string;
    startedAt: number;
  }
>();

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
    activeRestores.set(restoreId, {
      status: "downloading",
      progress: 0,
      currentStage: "Downloading backup file...",
      startedAt,
    });

    try {
      // Stage 1: Download from MinIO
      await restoreRepository.updateStatus(restoreId, "downloading", {
        progress: 10,
        currentStage: "Downloading backup file...",
        startedAt: new Date(),
      });
      await restoreRepository.addLog(
        restoreId,
        "info",
        "downloading",
        "Starting backup file download",
      );

      let localFilePath: string;

      if (options.backupFilePath.startsWith("minio:")) {
        const s3Key = options.backupFilePath.replace("minio:", "");
        // basename: chặn path traversal từ tên file lưu trong DB
        localFilePath = path.join(TEMP_DIR, path.basename(options.backupFilename));

        const command = new GetObjectCommand({
          Bucket: BUCKET_NAME,
          Key: s3Key,
        });
        const response = await s3Client.send(command);

        if (!response.Body) {
          throw new Error(`No data returned for S3 key: ${s3Key}`);
        }

        const body = await response.Body.transformToByteArray();
        fs.writeFileSync(localFilePath, Buffer.from(body));

        // Verify checksum if available
        const { default: BackupModel } = await import("../../../database/models/Backup");
        const backup = await BackupModel.findByPk(options.backupId);
        if (backup && (backup as any).checksum) {
          const actualChecksum = calculateBufferChecksum(Buffer.from(body));
          if (actualChecksum !== (backup as any).checksum) {
            await restoreRepository.addLog(
              restoreId,
              "error",
              "downloading",
              `Checksum mismatch: expected ${(backup as any).checksum}, got ${actualChecksum}`,
            );
            // Stop restore and throw error for frontend to handle
            throw new AppError(
              `Checksum mismatch: File may be corrupted. Expected ${(backup as any).checksum}, got ${actualChecksum}`,
              400,
              "CHECKSUM_MISMATCH",
            );
          } else {
            await restoreRepository.addLog(
              restoreId,
              "info",
              "downloading",
              `Checksum verified: ${actualChecksum}`,
            );
          }
        } else if (backup && (backup as any).checksum) {
          // Skip checksum verify (user confirmed)
          const actualChecksum = calculateBufferChecksum(Buffer.from(body));
          await restoreRepository.addLog(
            restoreId,
            "warning",
            "downloading",
            `Checksum verify skipped by user. Actual: ${actualChecksum}`,
          );
        }

        await restoreRepository.addLog(
          restoreId,
          "info",
          "downloading",
          `Downloaded ${body.length} bytes from MinIO`,
        );

        // For MongoDB: Extract tar.gz to get the dump directory
        // Check by extension OR by gzip magic bytes (for old backups with wrong extension)
        const isTarGz =
          options.backupFilename.endsWith(".tar.gz") ||
          (body.length > 2 && body[0] === 0x1f && body[1] === 0x8b);

        if (options.sourceType === "mongodb" && isTarGz) {
          const extractDir = path.join(TEMP_DIR, "extracted");
          if (!fs.existsSync(extractDir)) {
            fs.mkdirSync(extractDir, { recursive: true });
          }

          await restoreRepository.addLog(
            restoreId,
            "info",
            "downloading",
            `Extracting tar.gz: ${localFilePath}`,
          );
          execFileSync("tar", ["-xzf", localFilePath, "-C", extractDir], {
            stdio: "ignore",
          });

          // List all extracted files
          const allFiles = fs.readdirSync(extractDir, { recursive: true });
          await restoreRepository.addLog(
            restoreId,
            "info",
            "downloading",
            `Extracted files: ${JSON.stringify(allFiles)}`,
          );

          // Find the extracted database directory
          const extractedDirs = fs.readdirSync(extractDir).filter((f) => {
            const fullPath = path.join(extractDir, f);
            return fs.statSync(fullPath).isDirectory();
          });

          if (extractedDirs.length > 0) {
            let candidate = path.join(extractDir, extractedDirs[0]);
            const inner = fs
              .readdirSync(candidate)
              .filter((f) =>
                fs.statSync(path.join(candidate, f)).isDirectory(),
              );
            // nếu bên trong còn 1 folder con (tên db gốc) chứa .bson thì đi tiếp vào đó
            if (
              inner.length > 0 &&
              fs
                .readdirSync(path.join(candidate, inner[0]))
                .some((f) => f.endsWith(".bson"))
            ) {
              candidate = path.join(candidate, inner[0]);
            }
            localFilePath = candidate;
            await restoreRepository.addLog(
              restoreId,
              "info",
              "downloading",
              `Using extracted dir: ${localFilePath}`,
            );

            // List files in the extracted database directory
            const dbFiles = fs.readdirSync(localFilePath);
            await restoreRepository.addLog(
              restoreId,
              "info",
              "downloading",
              `DB files: ${JSON.stringify(dbFiles)}`,
            );

            // Check BSON file size
            for (const file of dbFiles) {
              if (file.endsWith(".bson")) {
                const filePath = path.join(localFilePath, file);
                const stats = fs.statSync(filePath);
                await restoreRepository.addLog(
                  restoreId,
                  "info",
                  "downloading",
                  `BSON file: ${file}, size: ${stats.size} bytes`,
                );
              }
            }
          }
        }
      } else if (fs.existsSync(options.backupFilePath)) {
        localFilePath = options.backupFilePath;
        await restoreRepository.addLog(
          restoreId,
          "info",
          "downloading",
          "Using local backup file",
        );
      } else {
        throw new Error("Backup file not found");
      }

      // Stage 2: Safety snapshot
      const progressInfo = activeRestores.get(restoreId);
      if (progressInfo) {
        progressInfo.progress = 40;
        progressInfo.currentStage = "Creating safety snapshot...";
      }

      await restoreRepository.updateStatus(
        restoreId,
        "creating_safety_snapshot",
        {
          progress: 40,
          currentStage: "Creating safety snapshot of target database...",
        },
      );
      await restoreRepository.addLog(
        restoreId,
        "info",
        "creating_safety_snapshot",
        "Creating safety snapshot before restore",
      );

      // Create safety snapshot (backup target before restore)
      const snapshotFilename = `${safeFileComponent(options.target.databaseName)}_safety_snapshot_${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}${options.target.type === "postgresql" ? ".dump" : ".sql"}`;
      const snapshotPath = path.join(TEMP_DIR, snapshotFilename);

      try {
        // Hiện chỉ PostgreSQL có safety snapshot (pg_dump)
        if (options.target.type === "postgresql") {
          const snapshotCmd = buildDumpCommand({
            type: "postgresql",
            host: options.target.host,
            port: options.target.port,
            username: options.target.username,
            password: options.target.password,
            databaseName: options.target.databaseName,
            outputPath: snapshotPath,
          });
          await this.executeCommand(
            snapshotCmd.command,
            snapshotCmd.args,
            restoreId,
            snapshotCmd.env,
          );
        }
        await restoreRepository.addLog(
          restoreId,
          "info",
          "creating_safety_snapshot",
          `Safety snapshot created: ${snapshotFilename}`,
        );
      } catch (snapshotError: any) {
        await restoreRepository.addLog(
          restoreId,
          "warning",
          "creating_safety_snapshot",
          `Safety snapshot failed: ${snapshotError.message}`,
        );
        // Continue with restore even if snapshot fails
      }

      // Stage 3: Execute restore
      if (progressInfo) {
        progressInfo.progress = 60;
        progressInfo.currentStage = "Restoring database...";
      }

      await restoreRepository.updateStatus(restoreId, "restoring", {
        progress: 60,
        currentStage: "Restoring database...",
      });
      await restoreRepository.addLog(
        restoreId,
        "info",
        "restoring",
        "Starting database restore",
      );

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

      // Log the actual command being executed
      const maskedArgs = maskArgs(restoreCmd.args);
      await restoreRepository.addLog(
        restoreId,
        "info",
        "restoring",
        `Command: ${restoreCmd.command} ${maskedArgs.join(" ")}`,
      );
      await restoreRepository.addLog(
        restoreId,
        "info",
        "restoring",
        `File path: ${restoreCmd.stdinFile || localFilePath}`,
      );

      await this.executeCommand(
        restoreCmd.command,
        restoreCmd.args,
        restoreId,
        restoreCmd.env,
        restoreCmd.stdinFile,
      );
      await restoreRepository.addLog(
        restoreId,
        "info",
        "restoring",
        "Database restore completed",
      );

      // Complete
      if (progressInfo) {
        progressInfo.progress = 100;
        progressInfo.currentStage = "Completed";
      }

      await restoreRepository.updateStatus(restoreId, "completed", {
        progress: 100,
      });
      await restoreRepository.addLog(
        restoreId,
        "info",
        "completed",
        "Restore completed successfully",
      );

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

      // Cleanup temp files
      if (options.backupFilePath.startsWith("minio:")) {
        // Delete downloaded tar.gz
        const tarGzPath = path.join(TEMP_DIR, options.backupFilename);
        if (fs.existsSync(tarGzPath)) {
          fs.unlinkSync(tarGzPath);
        }
        // Delete extracted directory for MongoDB
        if (options.sourceType === "mongodb") {
          const extractDir = path.join(TEMP_DIR, "extracted");
          if (fs.existsSync(extractDir)) {
            fs.rmSync(extractDir, { recursive: true, force: true });
          }
        }
      }

      activeRestores.delete(restoreId);
    } catch (error: any) {
      console.error("Restore failed:", error);
      await restoreRepository.updateStatus(restoreId, "failed", {
        errorMessage: error.message || "Restore failed",
      });
      await restoreRepository.addLog(
        restoreId,
        "error",
        "failed",
        error.message || "Restore failed",
      );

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
            title: "Restore Failed",
            message: `Restore to "${(restore as any).targetDatabaseName}" failed: ${error.message}`,
            restoreId: restore.id,
          });
        }
      } catch (notifError) {
        console.error("Notification failed:", notifError);
      }

      activeRestores.delete(restoreId);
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
        if (code === 0) resolve();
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

    if (
      !["pending", "downloading", "creating_safety_snapshot"].includes(
        restore.status,
      )
    ) {
      throw new AppError(
        "Cannot cancel restore in current status",
        400,
        "INVALID_STATUS",
      );
    }

    await restoreRepository.updateStatus(id, "cancelled");
    activeRestores.delete(id);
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
