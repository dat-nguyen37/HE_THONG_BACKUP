import filesyncJobRepository from '../repositories/filesync-job.repository';
import filesyncJobFileRepository from '../repositories/filesync-job-file.repository';
import { JobResponse, JobDetailResponse, JobFileResponse, PaginationQuery, PaginatedResponse } from '../types';
import { NotFoundError } from '../../auth/types/auth.types';

function toResponse(job: any): JobResponse {
  return {
    id: job.id,
    schedule_id: job.scheduleId,
    destination_id: job.destinationId,
    status: job.status,
    started_at: job.startedAt?.toISOString() || '',
    completed_at: job.completedAt?.toISOString() || null,
    total_files: job.totalFiles,
    success_files: job.successFiles,
    failed_files: job.failedFiles,
    logs: job.logs ? (typeof job.logs === 'string' ? JSON.parse(job.logs) : job.logs) : [],
    created_by: job.createdBy,
    created_at: job.createdAt?.toISOString() || '',
  };
}

function toFileResponse(file: any): JobFileResponse {
  return {
    id: file.id,
    job_id: file.jobId,
    source_id: file.sourceId,
    file_name: file.fileName,
    file_size: file.fileSize,
    source_path: file.sourcePath,
    dest_path: file.destPath,
    status: file.status,
    error_message: file.errorMessage,
    retry_count: file.retryCount,
    started_at: file.startedAt?.toISOString() || null,
    completed_at: file.completedAt?.toISOString() || null,
  };
}

const filesyncJobService = {
  async getAll(userId: string, query: PaginationQuery): Promise<PaginatedResponse<JobResponse>> {
    const page = query.page || 1;
    const limit = query.limit || 20;

    const { rows, count } = await filesyncJobRepository.findAll(userId, { page, limit });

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

  async getById(id: string): Promise<JobDetailResponse> {
    const job = await filesyncJobRepository.findById(id);
    if (!job) throw new NotFoundError('Job not found');

    const files = await filesyncJobFileRepository.findByJob(id);

    return {
      ...toResponse(job),
      files: files.map(toFileResponse),
    };
  },

  async getByDestination(destinationId: string, query: PaginationQuery): Promise<PaginatedResponse<JobResponse>> {
    const page = query.page || 1;
    const limit = query.limit || 20;

    const { rows, count } = await filesyncJobRepository.findByDestination(destinationId, { page, limit });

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

  async create(data: {
    destinationId: string;
    scheduleId?: string;
    createdBy?: string;
  }): Promise<JobResponse> {
    const job = await filesyncJobRepository.create(data);
    return toResponse(job);
  },

  async completeJob(
    id: string,
    status: 'completed' | 'failed' | 'partial',
    stats: { totalFiles: number; successFiles: number; failedFiles: number }
  ): Promise<JobResponse> {
    const job = await filesyncJobRepository.updateStatus(id, status, stats);
    if (!job) throw new NotFoundError('Job not found');
    return toResponse(job);
  },

  async addFile(data: {
    jobId: string;
    sourceId: string;
    fileName: string;
    fileSize: number;
    sourcePath: string;
    destPath: string;
  }): Promise<JobFileResponse> {
    const file = await filesyncJobFileRepository.create(data);
    return toFileResponse(file);
  },

  async updateFileStatus(
    id: string,
    status: 'transferring' | 'completed' | 'failed',
    errorMessage?: string
  ): Promise<JobFileResponse> {
    const file = await filesyncJobFileRepository.updateStatus(id, status, { errorMessage });
    if (!file) throw new NotFoundError('Job file not found');
    return toFileResponse(file);
  },

  async getJobStats(userId: string) {
    return filesyncJobRepository.getStats(userId);
  },
};

export default filesyncJobService;
