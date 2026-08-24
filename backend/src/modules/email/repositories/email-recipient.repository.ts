import EmailRecipient from '../../../database/models/EmailRecipient';

/**
 * Email Recipient Repository
 * Database operations cho EmailRecipient
 */
const emailRecipientRepository = {
  async findAllByUser(userId: string): Promise<any[]> {
    return EmailRecipient.findAll({
      where: { createdBy: userId },
      order: [['createdAt', 'DESC']],
    });
  },

  async findActiveByUser(userId: string): Promise<any[]> {
    return EmailRecipient.findAll({
      where: { createdBy: userId, isActive: true, isVerified: true },
    });
  },

  async findById(id: string): Promise<any | null> {
    return EmailRecipient.findByPk(id);
  },

  async findByEmailAndUser(email: string, userId: string): Promise<any | null> {
    return EmailRecipient.findOne({
      where: { email, createdBy: userId },
    });
  },

  async create(data: any): Promise<any> {
    return EmailRecipient.create(data);
  },

  async update(recipient: any, data: any): Promise<void> {
    await recipient.update(data);
  },

  async toggleActive(recipient: any): Promise<void> {
    await recipient.update({ isActive: !recipient.isActive });
  },

  async delete(recipient: any): Promise<void> {
    await recipient.destroy();
  },
};

export default emailRecipientRepository;
