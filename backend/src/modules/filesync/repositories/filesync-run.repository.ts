import FileSyncRun from '../../../database/models/FileSyncRun';
import FileSyncRunFile from '../../../database/models/FileSyncRunFile';
import FileSyncJob from '../../../database/models/FileSyncJob';
import FileSyncSource from '../../../database/models/FileSyncSource';

// Setup associations
FileSyncRun.belongsTo(FileSyncJob, { foreignKey: 'jobId', as: 'job' });
FileSyncJob.belongsTo(FileSyncSource, { foreignKey: 'sourceId', as: 'source' });
FileSyncJob.belongsTo(FileSyncSource, { foreignKey: 'destId', as: 'dest' });
FileSyncRun.hasMany(FileSyncRunFile, { foreignKey: 'runId', as: 'files' });
FileSyncRunFile.belongsTo(FileSyncRun, { foreignKey: 'runId', as: 'run' });

const filesyncRunRepository = {
  async findAll(userId: string, options?: { page?: number; limit?: number }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    return FileSyncRun.findAndCountAll({
      where: { createdBy: userId },
      include: [
        {
          model: FileSyncJob,
          as: 'job',
          required: false,
          include: [
            { model: FileSyncSource, as: 'source', attributes: ['id', 'name', 'type'], required: false },
            { model: FileSyncSource, as: 'dest', attributes: ['id', 'name', 'type'], required: false },
          ],
        },
      ],
      order: [['startedAt', 'DESC']],
      limit,
      offset,
    });
  },

  async findById(id: string, userId?: string) {
    return FileSyncRun.findOne({
      where: userId ? { id, createdBy: userId } : { id },
      include: [
        {
          model: FileSyncJob,
          as: 'job',
          required: false,
          include: [
            { model: FileSyncSource, as: 'source', attributes: ['id', 'name', 'type', 'host', 'bucket'], required: false },
            { model: FileSyncSource, as: 'dest', attributes: ['id', 'name', 'type', 'host', 'bucket'], required: false },
          ],
        },
        {
          model: FileSyncRunFile,
          as: 'files',
          required: false,
        },
      ],
      order: [[{ model: FileSyncRunFile, as: 'files' }, 'createdAt', 'ASC']],
    });
  },

  async create(data: any) {
    return FileSyncRun.create(data);
  },

  async update(id: string, data: any) {
    const run = await FileSyncRun.findByPk(id);
    if (!run) return null;
    await run.update(data);
    return run;
  },

  async saveFiles(files: any[]) {
    if (!files || files.length === 0) return [];
    return FileSyncRunFile.bulkCreate(files);
  },
};

export default filesyncRunRepository;
