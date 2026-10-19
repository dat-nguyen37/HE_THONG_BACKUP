import EmailConfig from '../../../database/models/EmailConfig';

/**
 * Email Config Repository
 * Database operations cho EmailConfig (SMTP settings)
 */
const emailConfigRepository = {
  async findByUserId(userId: string): Promise<any | null> {
    return EmailConfig.findOne({ where: { createdBy: userId } });
  },

  /** Cấu hình SMTP bất kỳ (mới cập nhật nhất) — dùng cho email hệ thống như quên mật khẩu */
  async findLatest(): Promise<any | null> {
    return EmailConfig.findOne({ order: [['updatedAt', 'DESC']] });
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
