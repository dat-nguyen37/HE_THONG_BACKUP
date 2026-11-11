import filesyncRunRepository from '../repositories/filesync-run.repository';
import filesyncEngineService, { ActiveFileProgress, ActiveRunProgress } from './filesync-engine.service';
import { NotFoundError } from '../../auth/types/auth.types';

const MAX_RESPONSE_LOG_LINES = 1200;

function parseBoundedStringArray(raw: any, maxLines: number = MAX_RESPONSE_LOG_LINES): string[] {
  if (!raw) return [];
  let arr: string[];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      arr = Array.isArray(parsed) ? parsed : [raw];
    } catch {
      arr = [raw];
    }
  } else {
    return [];
  }

  if (arr.length <= maxLines) return arr;
  const head = arr.slice(0, 40);
  const tailCount = Math.max(100, maxLines - 40);
  const tail = arr.slice(-tailCount);
  const hidden = arr.length - head.length - tail.length;
  return [
    ...head,
    `... [Đã ẩn ${hidden} dòng nhật ký cũ hơn để tối ưu bộ nhớ] ...`,
    ...tail,
  ];
}

function buildBaseResponse(run: any, options?: { totalBytes?: number; transferredBytes?: number; includeLogs?: boolean }) {
  const job = run.job || {};
  const source = job.source || {};
  const dest = job.dest || {};
  const includeLogs = options?.includeLogs ?? true;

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
    total_bytes: options?.totalBytes ?? 0,
    transferred_bytes: options?.transferredBytes ?? 0,
    logs: includeLogs ? parseBoundedStringArray(run.logs) : [],
    errors: includeLogs ? parseBoundedStringArray(run.errors, 300) : [],
    created_by: run.createdBy,
    created_at: run.createdAt ? new Date(run.createdAt).toISOString() : '',
    files: [] as any[],
  };
}

function mapActiveFile(f: ActiveFileProgress, idx: number, jobId: string | null, runId: string) {
  return {
    id: `active-${idx}`,
    job_id: jobId,
    run_id: runId,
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
  };
}

function applyActiveProgress(resp: any, activeProgress: ActiveRunProgress) {
  resp.status = activeProgress.status;
  if (activeProgress.completedAt) {
    resp.completed_at = activeProgress.completedAt;
  }
  if (activeProgress.status !== 'running' && activeProgress.duration > 0) {
    resp.duration = activeProgress.duration;
  }
  resp.total_files = activeProgress.totalFiles;
  resp.success_files = activeProgress.successFiles;
  resp.failed_files = activeProgress.failedFiles;
  resp.total_bytes = activeProgress.totalBytes;
  const inFlightFiles =
    activeProgress.activeFiles && activeProgress.activeFiles.length > 0
      ? activeProgress.activeFiles
      : activeProgress.currentFile
        ? [activeProgress.currentFile]
        : [];
  const inFlightBytes = inFlightFiles.reduce((sum, f) => sum + (f.transferredBytes || 0), 0);
  resp.transferred_bytes = activeProgress.completedBytes + inFlightBytes;
  resp.logs = activeProgress.getLogs ? activeProgress.getLogs() : activeProgress.logs;
  resp.errors = activeProgress.getErrors ? activeProgress.getErrors() : activeProgress.errors;

  const displayFiles: ActiveFileProgress[] = [...inFlightFiles];
  // Hiển thị file mới xử lý gần nhất lên trước
  for (let i = activeProgress.recentFiles.length - 1; i >= 0; i--) {
    displayFiles.push(activeProgress.recentFiles[i]);
  }
  resp.files = displayFiles.map((f, idx) => mapActiveFile(f, idx, resp.job_id, resp.id));
  return resp;
}

const filesyncRunService = {
  async getAll(userId: string, query: { page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;

    const { rows, count } = await filesyncRunRepository.findAll(userId, { page, limit });

    const data = rows.map((row: any) => {
      const resp = buildBaseResponse(row, { includeLogs: false });
      const activeProgress = filesyncEngineService.getActiveRunProgress(row.id);

      if (activeProgress) {
        resp.status = activeProgress.status;
        if (activeProgress.completedAt) resp.completed_at = activeProgress.completedAt;
        if (activeProgress.status !== 'running' && activeProgress.duration > 0) {
          resp.duration = activeProgress.duration;
        }
        resp.total_files = activeProgress.totalFiles;
        resp.success_files = activeProgress.successFiles;
        resp.failed_files = activeProgress.failedFiles;
      } else if (
        resp.status === 'running' &&
        (!row.jobId || !filesyncEngineService.isJobRunning(row.jobId))
      ) {
        // Bản ghi bị kẹt "running" trong DB dù tiến trình thực tế không còn chạy → tự đồng bộ về failed
        resp.status = 'failed';
        resp.completed_at = resp.completed_at || new Date().toISOString();
        void filesyncRunRepository
          .update(row.id, { status: 'failed', completedAt: new Date() })
          .catch(() => {});
      }

      return resp;
    });

    return {
      data,
      pagination: {
        page,
        limit,
        total: count,
        total_pages: Math.ceil(count / limit),
      },
    };
  },

  async getById(id: string, userId: string) {
    // Nếu job đang có trong RAM → chỉ load metadata nhẹ, KHÔNG query bảng filesync_run_files hay đọc cột logs khổng lồ
    const activeProgress = filesyncEngineService.getActiveRunProgress(id);
    if (activeProgress) {
      const runMeta = await filesyncRunRepository.findMetaById(id, userId);
      if (!runMeta) throw new NotFoundError('Run not found');
      const resp = buildBaseResponse(runMeta, { includeLogs: false });
      return applyActiveProgress(resp, activeProgress);
    }

    const result = await filesyncRunRepository.findById(id, userId);
    if (!result) throw new NotFoundError('Run not found');

    const { run, files, totalBytes, completedBytes } = result;
    const resp = buildBaseResponse(run, {
      totalBytes,
      transferredBytes: completedBytes,
      includeLogs: true,
    });
    if (
      resp.status === 'running' &&
      (!run.jobId || !filesyncEngineService.isJobRunning(run.jobId))
    ) {
      resp.status = 'failed';
      resp.completed_at = resp.completed_at || new Date().toISOString();
      void filesyncRunRepository
        .update(run.id, { status: 'failed', completedAt: new Date() })
        .catch(() => {});
    }
    resp.files = files.map((f: any) => ({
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
    }));
    return resp;
  },

  /**
   * Snapshot cho SSE stream: cache runMeta sau lần kiểm tra quyền đầu tiên
   * để vòng lặp mỗi 1 giây KHÔNG phải query PostgreSQL liên tục.
   */
  async getStreamUpdate(
    id: string,
    userId: string,
    cachedMeta: any | null,
    lastVersion: number,
  ): Promise<{ changed: boolean; version: number; runMeta: any; data: any | null }> {
    const activeProgress = filesyncEngineService.getActiveRunProgress(id);
    if (activeProgress) {
      const runMeta = cachedMeta || (await filesyncRunRepository.findMetaById(id, userId));
      if (!runMeta) throw new NotFoundError('Run not found');

      if (activeProgress.status === 'running' && activeProgress.version === lastVersion) {
        return { changed: false, version: lastVersion, runMeta, data: null };
      }

      const resp = buildBaseResponse(runMeta, { includeLogs: false });
      return {
        changed: true,
        version: activeProgress.version,
        runMeta,
        data: applyActiveProgress(resp, activeProgress),
      };
    }

    const data = await this.getById(id, userId);
    return { changed: true, version: -1, runMeta: cachedMeta, data };
  },
};

export default filesyncRunService;
