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
};
