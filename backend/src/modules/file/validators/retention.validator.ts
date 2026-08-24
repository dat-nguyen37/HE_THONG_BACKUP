import Joi from 'joi';

export const createRetentionSchema = Joi.object({
  connectionId: Joi.string().uuid().required(),
  name: Joi.string().min(1).max(255).required(),
  retentionDays: Joi.number().integer().min(1).max(365).required(),
  fileTypes: Joi.array().items(Joi.string()).default(['*']),
  isActive: Joi.boolean().default(true),
});

export const updateRetentionSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  retentionDays: Joi.number().integer().min(1).max(365),
  fileTypes: Joi.array().items(Joi.string()),
  isActive: Joi.boolean(),
}).min(1);
