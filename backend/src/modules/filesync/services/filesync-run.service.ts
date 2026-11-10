import filesyncRunRepository from '../repositories/filesync-run.repository';
import filesyncEngineService from './filesync-engine.service';
import { NotFoundError } from '../../auth/types/auth.types';

function toResponse(run: any) {
  let logs: string[] = [];
  if (run.logs) {
    if (Array.isArray(run.logs)) {
      logs = run.logs;
    } else if (typeof run.logs === 'string') {
      try {
        logs = JSON.parse(run.logs);
      } catch {
        logs = [run.logs];
      }
    }
  }

  let errors: string[] = [];
  if (run.errors) {
    if (Array.isArray(run.errors)) {
      errors = run.errors;
    } else if (typeof run.errors === 'string') {
      try {
        errors = JSON.parse(run.errors);
      } catch {
        errors = [run.errors];
      }
    }
  }

  const job = run.job || {};
  const source = job.source || {};
  const dest = job.dest || {};

  return {
    id: run.id,
    job_id: run.jobId,
    job_name: job.name || 'Đồng bộ file',
    source_name: source.name || 'Nguồn',
    source_path: job.sourcePath || '/',
    dest_name: dest.name || 'Máy đích',
    dest_path: job.destPath || '/',
    file_types: job.fileTypes || ['*'],
    schedule_id: run.scheduleId,
    destination_id: run.destinationId || job.destId,
    status: run.status,
    started_at: run.startedAt ? new Date(run.startedAt).toISOString() : '',
    completed_at: run.completedAt ? new Date(run.completedAt).toISOString() : null,
    duration: run.status === 'running' && run.startedAt
      ? Math.max(0, Date.now() - new Date(run.startedAt).getTime())
      : (run.duration || (run.completedAt && run.startedAt ? (new Date(run.completedAt).getTime() - new Date(run.startedAt).getTime()) : 0)),
    total_files: run.totalFiles || 0,
    success_files: run.successFiles || 0,
    failed_files: run.failedFiles || 0,
    logs,
    errors,
    created_by: run.createdBy,
    created_at: run.createdAt ? new Date(run.createdAt).toISOString() : '',
    files: (run.files || []).map((f: any) => ({
      id: f.id,
      job_id: f.jobId,
      run_id: f.runId,
      file_name: f.fileName,
      file_size: parseInt(f.fileSize) || 0,
      source_path: f.sourcePath,
      dest_path: f.destPath,
      status: f.status,
      error_message: f.errorMessage,
      retry_count: f.retryCount,
      started_at: f.startedAt ? new Date(f.startedAt).toISOString() : null,
      completed_at: f.completedAt ? new Date(f.completedAt).toISOString() : null,
    })),
  };
}

const filesyncRunService = {
  async getAll(userId: string, query: { page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;

    const { rows, count } = await filesyncRunRepository.findAll(userId, { page, limit });

    return {
      data: rows.map(toResponse),
      pagination: {
        page,
        limit,
        total: count,
        total_pages: Math.ceil(count / limit),
      },
    };
  },

  async getById(id: string, userId: string) {
    const run = await filesyncRunRepository.findById(id, userId);
    if (!run) throw new NotFoundError('Run not found');
    const resp = toResponse(run);

    // Nếu job đang chạy (hoặc mới chạy xong), ưu tiên lấy tiến độ chi tiết từng byte từ In-Memory Cache
    const activeProgress = filesyncEngineService.getActiveRunProgress(id);
    if (activeProgress) {
      resp.status = activeProgress.status;
      resp.total_files = activeProgress.totalFiles;
      resp.success_files = activeProgress.successFiles;
      resp.failed_files = activeProgress.failedFiles;
      resp.logs = activeProgress.logs;
      resp.errors = activeProgress.errors;
      // Trộn thông tin tiến độ từng byte vào mảng files
      resp.files = activeProgress.files.map((f, idx) => ({
        id: `active-${idx}`,
        job_id: run.jobId,
        run_id: run.id,
        file_name: f.fileName,
        file_size: f.fileSize,
        source_path: f.fileName,
        dest_path: f.fileName,
        status: f.status,
        transferred_bytes: f.transferredBytes,
        error_message: f.errorMessage || null,
        retry_count: 0,
        started_at: null,
        completed_at: null,
      }));
    }

    return resp;
  },
};

export default filesyncRunService;
