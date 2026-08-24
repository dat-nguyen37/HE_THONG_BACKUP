/**
 * Models Index
 * Export all Sequelize models
 */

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
import FileSyncDestination from './FileSyncDestination';
import FileSyncRule from './FileSyncRule';
import FileSyncSchedule from './FileSyncSchedule';
import FileSyncJob from './FileSyncJob';
import FileSyncJobFile from './FileSyncJobFile';

export {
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
  FileSyncDestination,
  FileSyncRule,
  FileSyncSchedule,
  FileSyncJob,
  FileSyncJobFile,
};

// Export default as object with all models
export default {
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
  FileSyncDestination,
  FileSyncRule,
  FileSyncSchedule,
  FileSyncJob,
  FileSyncJobFile,
};
