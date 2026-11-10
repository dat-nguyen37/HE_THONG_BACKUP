/**
 * SSH Server Validators
 */

import Joi from 'joi'

export const createSshServerSchema = Joi.object({
  name: Joi.string().min(1).max(255).required()
    .messages({ 'any.required': 'Server name is required' }),
  host: Joi.string().min(1).max(255).required()
    .messages({ 'any.required': 'Host is required' }),
  port: Joi.number().integer().min(1).max(65535).default(22),
  username: Joi.string().min(1).max(255).required()
    .messages({ 'any.required': 'Username is required' }),
  auth_type: Joi.string().valid('password', 'key').required()
    .messages({ 'any.required': 'Auth type is required' }),
  password: Joi.string().when('auth_type', {
    is: 'password',
    then: Joi.required().messages({ 'any.required': 'Password is required for password auth' }),
    otherwise: Joi.optional().allow(null, ''),
  }),
  private_key: Joi.string().when('auth_type', {
    is: 'key',
    then: Joi.required().messages({ 'any.required': 'Private key is required for key auth' }),
    otherwise: Joi.optional().allow(null, ''),
  }),
  passphrase: Joi.string().optional().allow(null, ''),
})

export const updateSshServerSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  host: Joi.string().min(1).max(255),
  port: Joi.number().integer().min(1).max(65535),
  username: Joi.string().min(1).max(255),
  auth_type: Joi.string().valid('password', 'key'),
  password: Joi.string().optional().allow(null, ''),
  private_key: Joi.string().optional().allow(null, ''),
  passphrase: Joi.string().optional().allow(null, ''),
  reset_host_key: Joi.boolean().optional(),
}).min(1)

export const testConnectionSchema = Joi.object({
  host: Joi.string().min(1).max(255).required(),
  port: Joi.number().integer().min(1).max(65535).default(22),
  username: Joi.string().min(1).max(255).required(),
  auth_type: Joi.string().valid('password', 'key').required(),
  password: Joi.string().optional().allow(null, ''),
  private_key: Joi.string().optional().allow(null, ''),
  passphrase: Joi.string().optional().allow(null, ''),
})

export const createDirectorySchema = Joi.object({
  path: Joi.string().min(1).required()
    .messages({ 'any.required': 'Directory path is required' }),
  permissions: Joi.string().pattern(/^[0-7]{3,4}$/).default('755'),
})

export const setPermissionsSchema = Joi.object({
  path: Joi.string().min(1).required(),
  permissions: Joi.string().pattern(/^[0-7]{3,4}$/).required(),
  recursive: Joi.boolean().default(false),
})

export const verifyServerPasswordSchema = Joi.object({
  password: Joi.string().min(1).required()
    .messages({ 'any.required': 'Vui lòng nhập mật khẩu xác thực' }),
})

export const terminalInputSchema = Joi.object({
  data: Joi.string().allow('').required(),
})

export const terminalResizeSchema = Joi.object({
  cols: Joi.number().integer().min(10).max(500).required(),
  rows: Joi.number().integer().min(5).max(200).required(),
})
