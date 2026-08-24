import EmailConfig from '../../../database/models/EmailConfig';

/**
 * Email Config Repository
 * Database operations cho EmailConfig (SMTP settings)
 */
const emailConfigRepository = {
  async findByUserId(userId: string): Promise<any | null> {
    return EmailConfig.findOne({ where: { createdBy: userId } });
  },

  async findById(id: string): Promise<any | null> {
    return EmailConfig.findByPk(id);
  },

  async create(data: any): Promise<any> {
    return EmailConfig.create(data);
  },

  async update(config: any, data: any): Promise<void> {
    await config.update(data);
  },

  async delete(config: any): Promise<void> {
    await config.destroy();
  },
};

export default emailConfigRepository;
