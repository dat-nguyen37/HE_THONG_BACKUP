import FileSyncJobFile from '../../../database/models/FileSyncJobFile';

const filesyncJobFileRepository = {
  async findByJob(jobId: string): Promise<FileSyncJobFile[]> {
    return FileSyncJobFile.findAll({
      where: { jobId },
      order: [['createdAt', 'DESC']],
    });
  },

  async findById(id: string): Promise<FileSyncJobFile | null> {
    return FileSyncJobFile.findByPk(id);
  },

  async create(data: {
    jobId: string;
    sourceId: string;
    fileName: string;
    fileSize: number;
    sourcePath: string;
    destPath: string;
  }): Promise<FileSyncJobFile> {
    return FileSyncJobFile.create({
      ...data,
      status: 'pending',
    });
  },

  async updateStatus(
    id: string,
    status: 'transferring' | 'completed' | 'failed',
    data?: { errorMessage?: string }
  ): Promise<FileSyncJobFile | null> {
    const file = await this.findById(id);
    if (!file) return null;

    const updateData: any = { status };
    if (status === 'transferring') {
      updateData.startedAt = new Date();
    } else if (status === 'completed' || status === 'failed') {
      updateData.completedAt = new Date();
    }
    if (data?.errorMessage) {
      updateData.errorMessage = data.errorMessage;
    }
    if (status === 'failed') {
      updateData.retryCount = file.retryCount + 1;
    }

    await file.update(updateData);
    return file;
  },

  async getStatsByJob(jobId: string): Promise<{
    total: number;
    pending: number;
    transferring: number;
    completed: number;
    failed: number;
  }> {
    const files = await FileSyncJobFile.findAll({
      where: { jobId },
      attributes: ['status'],
    });

    return files.reduce(
      (acc, file) => {
        acc[file.status as keyof typeof acc] = (acc[file.status as keyof typeof acc] || 0) + 1;
        return acc;
      },
      { total: files.length, pending: 0, transferring: 0, completed: 0, failed: 0 }
    );
  },

  async findFailedForRetry(jobId: string, maxRetryCount: number = 3): Promise<FileSyncJobFile[]> {
    return FileSyncJobFile.findAll({
      where: {
        jobId,
        status: 'failed',
        retryCount: { [require('sequelize').Op.lt]: maxRetryCount },
      },
    });
  },

  async deleteByJob(jobId: string): Promise<number> {
    return FileSyncJobFile.destroy({
      where: { jobId },
    });
  },
};

export default filesyncJobFileRepository;
