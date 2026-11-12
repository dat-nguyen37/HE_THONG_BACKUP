import { Op } from "sequelize";
import sequelize from "../../../database/config";
import FileSyncJob from "../../../database/models/FileSyncJob";
import FileSyncRun from "../../../database/models/FileSyncRun";
import FileSyncRunFile from "../../../database/models/FileSyncRunFile";
import BackupSchedule from "../../../database/models/BackupSchedule";
import filesyncJobRepository from "../repositories/filesync-job.repository";
import filesyncEngineService, { normalizeSyncPath } from "./filesync-engine.service";
import { NotFoundError } from "../../auth/types/auth.types";

function parseStringArray(val: any): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [val];
    } catch {
      return [val];
    }
  }
  return [];
}

function enrichJobResponse(job: any, latestFinishedRun?: any): any {
  const active = filesyncEngineService.getActiveRunProgressByJobId(job.id);
  const isRunning = active?.status === "running" || filesyncEngineService.isJobRunning(job.id);
  const resp = toResponse(job);
  resp.is_running = isRunning;
  resp.active_run_id = active?.status === "running" ? active.runId : null;
  resp.last_run_id = latestFinishedRun?.id || null;

  if (latestFinishedRun) {
    const runLogs = parseStringArray(latestFinishedRun.logs);
    const runErrors = parseStringArray(latestFinishedRun.errors);
    const runTime = latestFinishedRun.startedAt ? new Date(latestFinishedRun.startedAt) : null;
    const jobTime = resp.last_run_at ? new Date(resp.last_run_at) : null;

    // Nếu lần chạy đã kết thúc mới hơn hoặc có log/lỗi đầy đủ hơn thì dùng để hiện ở "Xem nhật ký"
    const isRunNewer = runTime && (!jobTime || runTime > jobTime);
    const baseLogs = isRunNewer || runLogs.length >= resp.last_logs.length ? [...runLogs] : [...resp.last_logs];

    const missingErrors = runErrors.filter((err) => !baseLogs.some((l: string) => l.includes(err)));
    if (missingErrors.length > 0) {
      baseLogs.push(
        "",
        "═══════════════════════════════════════════════",
        "❌ [FileSync] ĐỒNG BỘ THẤT BẠI",
        ...missingErrors.map((err) => `  Lỗi: ${err}`),
        "═══════════════════════════════════════════════",
      );
    }

    resp.last_logs = baseLogs;
    if (isRunNewer) {
      resp.last_run_at = runTime!.toISOString();
      resp.last_status = latestFinishedRun.status;
    }
  }

  if (!isRunning && resp.last_status === "running") {
    resp.last_status = latestFinishedRun?.status || "failed";
  }

  return resp;
}

function toResponse(job: any): any {
  return {
    id: job.id,
    name: job.name,
    source_id: job.sourceId,
    source_path: job.sourcePath,
    dest_id: job.destId,
    dest_path: job.destPath,
    file_types: job.fileTypes,
    delete_after_sync: job.deleteAfterSync || false,
    create_dest_dir: job.createDestDir || false,
    conflict_strategy: job.conflictStrategy || "skip",
    is_active: job.isActive,
    last_run_at: job.lastRunAt?.toISOString() || null,
    last_status: job.lastStatus,
    last_logs: Array.isArray(job.lastLogs) && job.lastLogs.length > 500
      ? job.lastLogs.slice(-500)
      : (job.lastLogs || []),
    created_by: job.createdBy,
    created_at: job.createdAt?.toISOString() || "",
  };
}

const filesyncJobService = {
  async getAll(userId: string) {
    const jobs = await filesyncJobRepository.findAll(userId);
    const jobIds = jobs.map((j: any) => j.id);
    const latestFinishedByJob = new Map<string, any>();

    if (jobIds.length > 0) {
      // Chỉ lấy metadata nhẹ của các run đã xong (không tải toàn bộ cột logs lịch sử để tránh phình RAM)
      const finishedRuns = await FileSyncRun.findAll({
        where: {
          jobId: { [Op.in]: jobIds },
          status: { [Op.ne]: "running" },
        },
        attributes: ["id", "jobId", "status", "startedAt", "completedAt"],
        order: [["startedAt", "DESC"]],
      });
      for (const r of finishedRuns) {
        if (r.jobId && !latestFinishedByJob.has(r.jobId)) {
          latestFinishedByJob.set(r.jobId, r);
        }
      }
    }

    return jobs.map((j: any) => enrichJobResponse(j, latestFinishedByJob.get(j.id)));
  },

  async getById(id: string, userId?: string) {
    const job = await filesyncJobRepository.findById(id, userId);
    if (!job) throw new NotFoundError("Job not found");
    const latestFinishedRun = await FileSyncRun.findOne({
      where: {
        jobId: job.id,
        status: { [Op.ne]: "running" },
      },
      order: [["startedAt", "DESC"]],
    });
    return enrichJobResponse(job, latestFinishedRun);
  },

  async create(data: any, userId: string) {
    const job = await filesyncJobRepository.create({
      name: data.name,
      sourceId: data.source_id,
      sourcePath: normalizeSyncPath(data.source_path),
      destId: data.dest_id,
      destPath: normalizeSyncPath(data.dest_path),
      fileTypes: data.file_types || ["*"],
      deleteAfterSync: data.delete_after_sync || false,
      createDestDir: Boolean(data.create_dest_dir),
      conflictStrategy: data.conflict_strategy || "skip",
      createdBy: userId,
    });
    return toResponse(job);
  },

  async update(id: string, data: any, userId: string) {
    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.source_id) updateData.sourceId = data.source_id;
    if (data.dest_id) updateData.destId = data.dest_id;
    if (data.source_path !== undefined)
      updateData.sourcePath = normalizeSyncPath(data.source_path);
    if (data.dest_path !== undefined)
      updateData.destPath = normalizeSyncPath(data.dest_path);
    if (data.file_types) updateData.fileTypes = data.file_types;
    if (data.delete_after_sync !== undefined)
      updateData.deleteAfterSync = data.delete_after_sync;
    if (data.create_dest_dir !== undefined)
      updateData.createDestDir = Boolean(data.create_dest_dir);
    if (data.conflict_strategy)
      updateData.conflictStrategy = data.conflict_strategy;
    if (data.is_active !== undefined) updateData.isActive = data.is_active;

    const job = await filesyncJobRepository.update(id, userId, updateData);
    if (!job) throw new NotFoundError("Job not found");
    return toResponse(job);
  },

  async delete(id: string, userId: string) {
    const job = await filesyncJobRepository.findById(id, userId);
    if (!job) throw new NotFoundError("Job not found");

    await sequelize.transaction(async (transaction) => {
      // Xoá lịch chạy liên kết với công việc
      await BackupSchedule.destroy({
        where: { filesyncJobId: id },
        transaction,
      });
      // Xoá chi tiết file và lịch sử lượt chạy của công việc
      await FileSyncRunFile.destroy({
        where: { jobId: id },
        transaction,
      });
      await FileSyncRun.destroy({
        where: { jobId: id },
        transaction,
      });
      // Xoá công việc đồng bộ
      await FileSyncJob.destroy({
        where: { id, createdBy: userId },
        transaction,
      });
    });
  },

  async toggle(id: string, userId: string) {
    const job = await filesyncJobRepository.findById(id, userId);
    if (!job) throw new NotFoundError("Job not found");
    const updated = await filesyncJobRepository.update(id, userId, {
      isActive: !job.isActive,
    });
    return toResponse(updated);
  },

  async updateSyncStatus(id: string, status: string, logs?: string[]) {
    const job = await filesyncJobRepository.findById(id);
    if (job) {
      await job.update({
        lastRunAt: new Date(),
        lastStatus: status,
        lastLogs: logs || [],
      });
    }
  },
};

export default filesyncJobService;
