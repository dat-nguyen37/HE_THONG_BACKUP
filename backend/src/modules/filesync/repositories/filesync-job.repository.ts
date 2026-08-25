import FileSyncJob from '../../../database/models/FileSyncJob';

const filesyncJobRepository = {
  async findAll(userId: string): Promise<FileSyncJob[]> {
    return FileSyncJob.findAll({
      where: { createdBy: userId },
      order: [['createdAt', 'DESC']],
    });
  },

  async findById(id: string, userId: string): Promise<FileSyncJob | null> {
    return FileSyncJob.findOne({
      where: { id, createdBy: userId },
    });
  },

  async findByIdOnly(id: string): Promise<FileSyncJob | null> {
    return FileSyncJob.findByPk(id);
  },

  async create(data: any): Promise<FileSyncJob> {
    return FileSyncJob.create(data);
  },

  async update(id: string, userId: string, data: any): Promise<FileSyncJob | null> {
    const job = await this.findById(id, userId);
    if (!job) return null;
    await job.update(data);
    return job;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const deleted = await FileSyncJob.destroy({
      where: { id, createdBy: userId },
    });
    return deleted > 0;
  },

  async findActive(userId: string): Promise<FileSyncJob[]> {
    return FileSyncJob.findAll({
      where: { createdBy: userId, isActive: true },
      order: [['createdAt', 'DESC']],
    });
  },
};

export default filesyncJobRepository;
