import Joi from 'joi';

/**
 * Schedule Validators
 * Joi schemas cho schedule endpoints
 */

export const createScheduleSchema = Joi.object({
  connectionId: Joi.string().uuid().required().messages({
    'string.uuid': 'Invalid connection ID',
    'any.required': 'Connection ID is required',
  }),
  name: Joi.string().min(1).max(255).required().messages({
    'string.empty': 'Schedule name is required',
    'string.max': 'Schedule name must be at most 255 characters',
  }),
  cronExpression: Joi.string().required().messages({
    'string.empty': 'Cron expression is required',
  }),
  timezone: Joi.string().default('Asia/Ho_Chi_Minh'),
  maxBackups: Joi.number().integer().min(1).max(100).default(7),
});

export const updateScheduleSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  cronExpression: Joi.string(),
  timezone: Joi.string(),
  maxBackups: Joi.number().integer().min(1).max(100),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

export const validateCronSchema = Joi.object({
  cronExpression: Joi.string().required().messages({
    'string.empty': 'Cron expression is required',
  }),
});
