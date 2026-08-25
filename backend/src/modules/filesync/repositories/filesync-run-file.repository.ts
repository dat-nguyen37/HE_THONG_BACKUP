import FileSyncRunFile from '../../../database/models/FileSyncRunFile';

const filesyncRunFileRepository = {
  async findByJob(jobId: string) {
    return FileSyncRunFile.findAll({
      where: { jobId },
      order: [['createdAt', 'DESC']],
    });
  },
};

export default filesyncRunFileRepository;
