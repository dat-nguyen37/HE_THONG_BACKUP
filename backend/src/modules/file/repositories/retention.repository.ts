import { Op } from 'sequelize';
import RetentionConfig from '../../../database/models/RetentionConfig';
import Backup from '../../../database/models/Backup';
import Connection from '../../../database/models/Connection';

/**
 * Retention Repository
 * Database operations cho RetentionConfig
 */
const retentionRepository = {
  async findAllByUser(userId: string): Promise<any[]> {
    return RetentionConfig.findAll({
      where: { createdBy: userId },
      include: [
        { model: Connection, as: 'connection', attributes: ['name', 'type'] },
      ],
      order: [['createdAt', 'DESC']],
    });
  },

  async findById(id: string): Promise<any | null> {
    return RetentionConfig.findByPk(id);
  },

  async findByConnectionAndUser(
    connectionId: string,
    userId: string
  ): Promise<any | null> {
    return RetentionConfig.findOne({
      where: { connectionId, createdBy: userId },
    });
  },

  async create(data: any): Promise<any> {
    return RetentionConfig.create(data);
  },

  async update(config: any, data: any): Promise<void> {
    await config.update(data);
  },

  async toggleActive(config: any): Promise<void> {
    await config.update({ isActive: !config.isActive });
  },

  async delete(config: any): Promise<void> {
    await config.destroy();
  },

  async findActiveConfigs(): Promise<any[]> {
    return RetentionConfig.findAll({
      where: { isActive: true },
    });
  },

  async findOldBackups(
    connectionId: string,
    userId: string,
    cutoffDate: Date,
    fileTypes: string[]
  ): Promise<any[]> {
    const where: any = {
      connectionId,
      createdBy: userId,
      status: 'completed',
      createdAt: { [Op.lt]: cutoffDate },
    };

    if (fileTypes && !fileTypes.includes('*')) {
      where.filename = {
        [Op.or]: fileTypes.map((ext) => ({
          [Op.iLike]: `%.${ext}`,
        })),
      };
    }

    return Backup.findAll({ where });
  },

  async deleteFile(backup: any): Promise<void> {
    await backup.destroy();
  },
};

export default retentionRepository;
