import Joi from 'joi';

/**
 * Schedule Validators
 * Joi schemas cho schedule endpoints
 */

export const createScheduleSchema = Joi.object({
  type: Joi.string().valid('db', 'file').default('db'),
  connectionId: Joi.string().uuid().allow(null, ''),
  filesyncJobId: Joi.string().uuid().allow(null, ''),
  name: Joi.string().min(1).max(255).required().messages({
    'string.empty': 'Schedule name is required',
    'string.max': 'Schedule name must be at most 255 characters',
  }),
  cronExpression: Joi.string().required().messages({
    'string.empty': 'Cron expression is required',
  }),
  timezone: Joi.string().default('Asia/Ho_Chi_Minh'),
}).custom((value, helpers) => {
  if (value.type === 'db' && !value.connectionId) {
    return helpers.error('any.custom', { message: 'Connection ID is required for DB schedules' });
  }
  if (value.type === 'file' && !value.filesyncJobId) {
    return helpers.error('any.custom', { message: 'File sync Job ID is required for file schedules' });
  }
  return value;
});

export const updateScheduleSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  cronExpression: Joi.string(),
  timezone: Joi.string(),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

export const validateCronSchema = Joi.object({
  cronExpression: Joi.string().required().messages({
    'string.empty': 'Cron expression is required',
  }),
});
