/**
 * Models Index
 * Export all Sequelize models
 */

import { Model, ModelStatic } from 'sequelize';
import Company from './Company';
import User from './User';
import RefreshToken from './RefreshToken';
import LoginHistory from './LoginHistory';
import Connection from './Connection';
import Backup from './Backup';
import BackupSchedule from './BackupSchedule';
import Restore from './Restore';
import RestoreLog from './RestoreLog';
import RetentionConfig from './RetentionConfig';
import EmailConfig from './EmailConfig';
import EmailRecipient from './EmailRecipient';
import NotificationPreference from './NotificationPreference';
import TwoFactorConfig from './TwoFactorConfig';
import Alert from './Alert';
import SshServer from './SshServer';
import FileSyncSource from './FileSyncSource';
import FileSyncRun from './FileSyncRun';
import FileSyncRunFile from './FileSyncRunFile';
import FileSyncJob from './FileSyncJob';

// ─── Company Associations ────────────────────────────────────────────────────
Company.hasMany(User, { foreignKey: 'company_id', as: 'users' });
User.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

Company.hasMany(SshServer, { foreignKey: 'company_id', as: 'sshServers' });
SshServer.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

const companyCamelModels: ReadonlyArray<{ model: ModelStatic<Model>; as: string }> = [
  { model: Connection, as: 'connections' },
  { model: Backup, as: 'backups' },
  { model: BackupSchedule, as: 'schedules' },
  { model: Restore, as: 'restores' },
  { model: RetentionConfig, as: 'retentionConfigs' },
  { model: FileSyncSource, as: 'fileSyncSources' },
  { model: FileSyncJob, as: 'fileSyncJobs' },
  { model: FileSyncRun, as: 'fileSyncRuns' },
  { model: Alert, as: 'alerts' },
  { model: EmailConfig, as: 'emailConfigs' },
  { model: EmailRecipient, as: 'emailRecipients' },
  { model: NotificationPreference, as: 'notificationPreferences' },
];

for (const { model, as } of companyCamelModels) {
  Company.hasMany(model, { foreignKey: 'companyId', as });
  model.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });
}

export {
  Company,
  User,
  RefreshToken,
  LoginHistory,
  Connection,
  Backup,
  BackupSchedule,
  Restore,
  RestoreLog,
  RetentionConfig,
  EmailConfig,
  EmailRecipient,
  NotificationPreference,
  TwoFactorConfig,
  Alert,
  SshServer,
  FileSyncSource,
  FileSyncRun,
  FileSyncRunFile,
  FileSyncJob,
};

export default {
  Company,
  User,
  RefreshToken,
  LoginHistory,
  Connection,
  Backup,
  BackupSchedule,
  Restore,
  RestoreLog,
  RetentionConfig,
  EmailConfig,
  EmailRecipient,
  NotificationPreference,
  TwoFactorConfig,
  Alert,
  SshServer,
  FileSyncSource,
  FileSyncRun,
  FileSyncRunFile,
  FileSyncJob,
};
