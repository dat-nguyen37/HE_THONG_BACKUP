import FileSyncJob from '../../../database/models/FileSyncJob';

const filesyncJobRepository = {
  async findAll(userId: string, options?: { page?: number; limit?: number }): Promise<{ rows: FileSyncJob[]; count: number }> {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    return FileSyncJob.findAndCountAll({
      where: { createdBy: userId },
      order: [['startedAt', 'DESC']],
      limit,
      offset,
    });
  },

  async findById(id: string): Promise<FileSyncJob | null> {
    return FileSyncJob.findByPk(id);
  },

  async findByDestination(destinationId: string, options?: { page?: number; limit?: number }): Promise<{ rows: FileSyncJob[]; count: number }> {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    return FileSyncJob.findAndCountAll({
      where: { destinationId },
      order: [['startedAt', 'DESC']],
      limit,
      offset,
    });
  },

  async create(data: {
    destinationId: string;
    scheduleId?: string;
    createdBy?: string;
  }): Promise<FileSyncJob> {
    return FileSyncJob.create({
      ...data,
      status: 'running',
      startedAt: new Date(),
    });
  },

  async updateStatus(
    id: string,
    status: 'completed' | 'failed' | 'partial',
    data: { totalFiles: number; successFiles: number; failedFiles: number; logs?: string[] }
  ): Promise<FileSyncJob | null> {
    const job = await this.findById(id);
    if (!job) return null;

    const updateData: any = {
      status,
      completedAt: new Date(),
      totalFiles: data.totalFiles,
      successFiles: data.successFiles,
      failedFiles: data.failedFiles,
    };

    // Store logs as JSON string
    if (data.logs) {
      updateData.logs = JSON.stringify(data.logs);
    }

    await job.update(updateData);
    return job;
  },

  async getStats(userId: string): Promise<{
    total: number;
    running: number;
    completed: number;
    failed: number;
  }> {
    const jobs = await FileSyncJob.findAll({
      where: { createdBy: userId },
      attributes: ['status'],
    });

    return jobs.reduce(
      (acc, job) => {
        acc[job.status as keyof typeof acc] = (acc[job.status as keyof typeof acc] || 0) + 1;
        return acc;
      },
      { total: jobs.length, running: 0, completed: 0, failed: 0, partial: 0 } as any
    );
  },
};

export default filesyncJobRepository;
