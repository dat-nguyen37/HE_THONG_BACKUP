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
  targetDatabaseName: Joi.string().min(1).max(255).required().messages({
    'string.empty': 'Target database name is required',
  }),
  confirmDatabaseName: Joi.string().min(1).max(255).required().messages({
    'any.only': 'Please type the database name to confirm',
  }),
});
