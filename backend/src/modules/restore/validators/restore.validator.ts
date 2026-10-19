import Joi from 'joi';

export const createRestoreSchema = Joi.object({
  backupId: Joi.string().uuid().required().messages({
    'string.uuid': 'Invalid backup ID',
    'any.required': 'Backup ID is required',
  }),
  targetConnectionId: Joi.string().uuid().required().messages({
    'string.uuid': 'Invalid target connection ID',
    'any.required': 'Target connection ID is required',
  }),
  // Được truyền vào lệnh restore: không bắt đầu bằng "-", không chứa ký tự điều khiển
  targetDatabaseName: Joi.string().min(1).max(255).pattern(/^(?!-)[^\x00-\x1f\x7f]+$/).required().messages({
    'string.empty': 'Target database name is required',
    'string.pattern.base': 'Tên database không được bắt đầu bằng "-" hoặc chứa ký tự điều khiển',
  }),
  confirmDatabaseName: Joi.string().min(1).max(255).required().messages({
    'any.only': 'Please type the database name to confirm',
  }),
});
