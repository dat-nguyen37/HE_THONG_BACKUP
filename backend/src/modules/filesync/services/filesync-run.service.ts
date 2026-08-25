import filesyncRunRepository from '../repositories/filesync-run.repository';
import { NotFoundError } from '../../auth/types/auth.types';

function toResponse(run: any) {
  return {
    id: run.id,
    schedule_id: run.scheduleId,
    destination_id: run.destinationId,
    status: run.status,
    started_at: run.startedAt?.toISOString() || '',
    completed_at: run.completedAt?.toISOString() || null,
    total_files: run.totalFiles,
    success_files: run.successFiles,
    failed_files: run.failedFiles,
    logs: run.logs ? (typeof run.logs === 'string' ? JSON.parse(run.logs) : run.logs) : [],
    created_by: run.createdBy,
    created_at: run.createdAt?.toISOString() || '',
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

  async getById(id: string) {
    const run = await filesyncRunRepository.findById(id);
    if (!run) throw new NotFoundError('Run not found');
    return toResponse(run);
  },
};

export default filesyncRunService;
