import FileSyncRun from '../../../database/models/FileSyncRun';

const filesyncRunRepository = {
  async findAll(userId: string, options?: { page?: number; limit?: number }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    return FileSyncRun.findAndCountAll({
      where: { createdBy: userId },
      order: [['startedAt', 'DESC']],
      limit,
      offset,
    });
  },

  async findById(id: string) {
    return FileSyncRun.findByPk(id);
  },
};

export default filesyncRunRepository;
