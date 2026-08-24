import Joi from "joi";

export const verifyTwoFactorSchema = Joi.object({
  code: Joi.string().length(6).required().messages({
    "string.length": "Verification code must be 6 digits",
    "any.required": "Verification code is required",
  }),
});

export const disableTwoFactorSchema = Joi.object({
  password: Joi.string().required().messages({
    "any.required": "Password is required to disable 2FA",
  }),
  code: Joi.string().length(6).required().messages({
    "string.length": "Verification code must be 6 digits",
    "any.required": "Verification code is required",
  }),
});

export const loginTwoFactorSchema = Joi.object({
  tempToken: Joi.string().required().messages({
    "any.required": "Temporary token is required",
  }),
  code: Joi.string().min(6).max(8).required().messages({
    "string.min": "Code must be at least 6 characters",
    "string.max": "Code must be at most 8 characters",
    "any.required": "Verification code is required",
  }),
});
