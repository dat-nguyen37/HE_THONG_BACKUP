import sequelize from "../../../database/config";
import FileSyncJob from "../../../database/models/FileSyncJob";
import FileSyncRun from "../../../database/models/FileSyncRun";
import FileSyncRunFile from "../../../database/models/FileSyncRunFile";
import BackupSchedule from "../../../database/models/BackupSchedule";
import filesyncJobRepository from "../repositories/filesync-job.repository";
import filesyncEngineService from "./filesync-engine.service";
import { NotFoundError } from "../../auth/types/auth.types";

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
    conflict_strategy: job.conflictStrategy || "skip",
    is_active: job.isActive,
    last_run_at: job.lastRunAt?.toISOString() || null,
    last_status: job.lastStatus,
    last_logs: job.lastLogs || [],
    created_by: job.createdBy,
    created_at: job.createdAt?.toISOString() || "",
  };
}

const filesyncJobService = {
  async getAll(userId: string) {
    const jobs = await filesyncJobRepository.findAll(userId);
    return jobs.map((j: any) => {
      const active = filesyncEngineService.getActiveRunProgressByJobId(j.id);
      const isRunning = !!active || filesyncEngineService.isJobRunning(j.id);
      const resp = toResponse(j);
      resp.is_running = isRunning;
      resp.active_run_id = active?.runId || null;
      return resp;
    });
  },

  async getById(id: string, userId?: string) {
    const job = await filesyncJobRepository.findById(id, userId);
    if (!job) throw new NotFoundError("Job not found");
    const active = filesyncEngineService.getActiveRunProgressByJobId(job.id);
    const isRunning = !!active || filesyncEngineService.isJobRunning(job.id);
    const resp = toResponse(job);
    resp.is_running = isRunning;
    resp.active_run_id = active?.runId || null;
    return resp;
  },

  async create(data: any, userId: string) {
    const job = await filesyncJobRepository.create({
      name: data.name,
      sourceId: data.source_id,
      sourcePath: data.source_path || "/",
      destId: data.dest_id,
      destPath: data.dest_path || "/",
      fileTypes: data.file_types || ["*"],
      deleteAfterSync: data.delete_after_sync || false,
      conflictStrategy: data.conflict_strategy || "skip",
      createdBy: userId,
    });
    return toResponse(job);
  },

  async update(id: string, data: any, userId: string) {
    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.source_path !== undefined)
      updateData.sourcePath = data.source_path;
    if (data.dest_path !== undefined) updateData.destPath = data.dest_path;
    if (data.file_types) updateData.fileTypes = data.file_types;
    if (data.delete_after_sync !== undefined)
      updateData.deleteAfterSync = data.delete_after_sync;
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
