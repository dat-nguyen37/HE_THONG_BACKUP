import NotificationPreference from '../../../database/models/NotificationPreference';

/**
 * Notification Repository
 * Database operations cho NotificationPreference
 */
const notificationRepository = {
  async findByUserId(userId: string): Promise<any | null> {
    return NotificationPreference.findOne({ where: { createdBy: userId } });
  },

  async findOrCreate(userId: string): Promise<any> {
    let prefs = await NotificationPreference.findOne({
      where: { createdBy: userId },
    });

    if (!prefs) {
      prefs = await NotificationPreference.create({
        createdBy: userId,
        notifyOnBackupSuccess: true,
        notifyOnBackupFailure: true,
        notifyOnRestoreSuccess: true,
        notifyOnRestoreFailure: true,
        notifyOnScheduleMissed: true,
        maxEmailsPerHour: 10,
      } as any);
    }

    return prefs;
  },

  async update(prefs: any, data: any): Promise<void> {
    await prefs.update(data);
  },
};

export default notificationRepository;
