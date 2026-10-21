import { Op } from 'sequelize';
import RetentionConfig from '../../../database/models/RetentionConfig';
import Backup from '../../../database/models/Backup';
import Connection from '../../../database/models/Connection';

// Số bản backup mới nhất luôn được giữ lại cho mỗi connection (mặc định 3)
const RETENTION_MIN_KEEP = Math.max(
  1,
  parseInt(process.env.RETENTION_MIN_KEEP || '3', 10) || 3
);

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

  async findPageByUser(userId: string, limit: number, offset: number): Promise<{ count: number; rows: any[] }> {
    return RetentionConfig.findAndCountAll({
      where: { createdBy: userId },
      include: [
        { model: Connection, as: 'connection', attributes: ['name', 'type'] },
      ],
      order: [['createdAt', 'DESC']],
      limit,
      offset,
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

    // Chốt an toàn: luôn giữ RETENTION_MIN_KEEP bản completed mới nhất của connection,
    // kể cả khi chúng đã quá hạn (vd. backup thất bại liên tục nhiều ngày)
    const { createdAt: _cutoff, ...newestWhere } = where;
    const newest = await Backup.findAll({
      where: newestWhere,
      attributes: ['id'],
      order: [['createdAt', 'DESC']],
      limit: RETENTION_MIN_KEEP,
    });
    if (newest.length > 0) {
      where.id = { [Op.notIn]: newest.map((b: any) => b.id) };
    }

    return Backup.findAll({ where });
  },

  async deleteFile(backup: any): Promise<void> {
    await backup.destroy();
  },
};

export default retentionRepository;
