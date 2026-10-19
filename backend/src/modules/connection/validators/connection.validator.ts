import Joi from 'joi';

/**
 * Connection Validators
 * Joi schemas cho connection endpoints
 */

const databaseTypes = ['postgresql', 'mysql', 'mongodb', 'mssql'];

// host/username/databaseName được truyền vào lệnh dump/restore:
// không cho bắt đầu bằng "-" (bị hiểu là option) và không chứa ký tự điều khiển
const SAFE_ARG = /^(?!-)[^\x00-\x1f\x7f]+$/;
const SAFE_ARG_MESSAGE = '{#label} không được bắt đầu bằng "-" hoặc chứa ký tự điều khiển';
const safeArg = () =>
  Joi.string().min(1).max(255).pattern(SAFE_ARG).messages({ 'string.pattern.base': SAFE_ARG_MESSAGE });

export const createConnectionSchema = Joi.object({
  name: Joi.string().min(1).max(255).required().messages({
    'string.empty': 'Connection name is required',
    'string.min': 'Connection name must be at least 1 character',
    'string.max': 'Connection name must be at most 255 characters',
  }),
  type: Joi.string().valid(...databaseTypes).required().messages({
    'any.only': `Database type must be one of: ${databaseTypes.join(', ')}`,
    'any.required': 'Database type is required',
  }),
  host: safeArg().when('uri', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required(),
  }).messages({
    'string.empty': 'Host is required',
  }),
  port: Joi.number().integer().min(1).max(65535).when('uri', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required(),
  }).messages({
    'number.base': 'Port must be a number',
    'number.min': 'Port must be at least 1',
    'number.max': 'Port must be at most 65535',
  }),
  username: safeArg().when('uri', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required(),
  }).messages({
    'string.empty': 'Username is required',
  }),
  password: Joi.string().min(1).required().messages({
    'string.empty': 'Password is required',
  }),
  databaseName: safeArg().required().messages({
    'string.empty': 'Database name is required',
  }),
  uri: Joi.string().allow(null, '').optional(),
});

export const updateConnectionSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  type: Joi.string().valid(...databaseTypes),
  host: safeArg(),
  port: Joi.number().integer().min(1).max(65535),
  username: safeArg(),
  password: Joi.string().min(1),
  databaseName: safeArg(),
  uri: Joi.string().uri().allow(null, ''),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

export const testConnectionSchema = Joi.object({
  type: Joi.string().valid(...databaseTypes).required(),
  host: Joi.string().min(1).max(255).when('uri', {
    is: Joi.exist().not('').not(null),
    then: Joi.optional(),
    otherwise: Joi.required(),
  }),
  port: Joi.number().integer().min(1).max(65535).when('uri', {
    is: Joi.exist().not('').not(null),
    then: Joi.optional(),
    otherwise: Joi.required(),
  }),
  username: Joi.string().min(1).max(255).when('uri', {
    is: Joi.exist().not('').not(null),
    then: Joi.optional(),
    otherwise: Joi.required(),
  }),
  password: Joi.string().min(1).when('uri', {
    is: Joi.exist().not('').not(null),
    then: Joi.optional(),
    otherwise: Joi.required(),
  }),
  databaseName: Joi.string().min(1).max(255).required(),
  uri: Joi.string().allow(null, '').optional(),
});
