import Joi from 'joi';

/**
 * Backup Validators
 * Joi schemas cho backup endpoints
 */

export const createBackupSchema = Joi.object({
  connectionId: Joi.string().uuid().required().messages({
    'string.uuid': 'Invalid connection ID',
    'any.required': 'Connection ID is required',
  }),
});

export const getBackupsSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});
