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

const DEFAULT_FILES_LIMIT = 200;

const jobInclude = [
  {
    model: FileSyncJob,
    as: 'job',
    required: false,
    include: [
      { model: FileSyncSource, as: 'source', attributes: ['id', 'name', 'type', 'host', 'bucket'], required: false },
      { model: FileSyncSource, as: 'dest', attributes: ['id', 'name', 'type', 'host', 'bucket'], required: false },
    ],
  },
];

const filesyncRunRepository = {
  async findAll(userId: string, options?: { page?: number; limit?: number }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    return FileSyncRun.findAndCountAll({
      where: { createdBy: userId },
      attributes: { exclude: ['logs', 'errors'] },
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

  /** Chỉ lấy thông tin run + job (không query bảng filesync_run_files, không đọc cột logs/errors) */
  async findMetaById(id: string, userId?: string) {
    return FileSyncRun.findOne({
      where: userId ? { id, createdBy: userId } : { id },
      attributes: { exclude: ['logs', 'errors'] },
      include: jobInclude,
    });
  },

  async findById(id: string, userId?: string, options?: { filesLimit?: number }) {
    const run = await FileSyncRun.findOne({
      where: userId ? { id, createdBy: userId } : { id },
      include: jobInclude,
    });
    if (!run) return null;

    const filesLimit = options?.filesLimit ?? DEFAULT_FILES_LIMIT;
    const [files, totalBytesRaw, completedBytesRaw] = await Promise.all([
      FileSyncRunFile.findAll({
        where: { runId: id },
        order: [['createdAt', 'DESC']],
        limit: filesLimit,
      }),
      FileSyncRunFile.sum('fileSize', { where: { runId: id } }),
      FileSyncRunFile.sum('fileSize', { where: { runId: id, status: 'completed' } }),
    ]);

    return {
      run,
      files,
      totalBytes: Number(totalBytesRaw) || 0,
      completedBytes: Number(completedBytesRaw) || 0,
    };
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
