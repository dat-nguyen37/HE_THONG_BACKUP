import { Op } from 'sequelize';
import sequelize from './config';
import {
  Alert,
  Backup,
  BackupSchedule,
  Company,
  Connection,
  EmailConfig,
  EmailRecipient,
  FileSyncJob,
  FileSyncRun,
  FileSyncSource,
  NotificationPreference,
  Restore,
  RetentionConfig,
  SshServer,
  User,
} from './models';

/**
 * Đảm bảo có ít nhất 1 công ty mặc định và gán `company_id` cho dữ liệu cũ chưa có công ty.
 * An toàn khi chạy lặp lại (idempotent): các bản ghi đã có `company_id` sẽ không bị ghi đè.
 */
export async function migrateDefaultCompany(): Promise<void> {
  await sequelize.transaction(async (transaction) => {
    let defaultCompany = await Company.findOne({
      order: [['createdAt', 'ASC']],
      transaction,
    });

    let createdDefault = false;
    if (!defaultCompany) {
      defaultCompany = await Company.create(
        {
          code: 'DEFAULT',
          name: 'Công ty mặc định',
          description: 'Công ty mặc định cho dữ liệu hiện có trước khi phân tách đa công ty',
          isActive: true,
        },
        { transaction },
      );
      createdDefault = true;
    }

    const companyId = defaultCompany.id;
    let totalBackfilled = 0;

    // Gán cho user không phải admin hệ thống nếu chưa thuộc công ty nào
    const [updatedUsers] = await User.update(
      { company_id: companyId },
      {
        where: {
          company_id: null,
          role: { [Op.ne]: 'admin' },
        },
        transaction,
      },
    );
    totalBackfilled += updatedUsers;

    const [updatedSshServers] = await SshServer.update(
      { company_id: companyId },
      { where: { company_id: null }, transaction },
    );
    totalBackfilled += updatedSshServers;

    const camelModels = [
      Connection,
      FileSyncSource,
      FileSyncJob,
      FileSyncRun,
      Backup,
      BackupSchedule,
      Restore,
      RetentionConfig,
      Alert,
      EmailConfig,
      EmailRecipient,
      NotificationPreference,
    ];

    for (const model of camelModels) {
      const [updated] = await (model as any).update(
        { companyId },
        { where: { companyId: null }, transaction },
      );
      totalBackfilled += updated;
    }

    if (createdDefault || totalBackfilled > 0) {
      console.log(
        `🏢 Multi-company migration: công ty mặc định "${defaultCompany.name}" (${defaultCompany.code}), đã cập nhật ${totalBackfilled} bản ghi cũ.`,
      );
    }
  });
}

