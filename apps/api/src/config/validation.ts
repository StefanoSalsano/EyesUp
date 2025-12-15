import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'staging', 'production', 'preview').default('development'),
  PORT: Joi.number().default(3000),

  DATABASE_URL: Joi.string().uri().required(),
  PRISMA_LOG_LEVEL: Joi.string().valid('query', 'error', 'warn', 'info').optional(),
  CORS_ORIGIN: Joi.string().allow('').default('http://localhost:4200'),

  JWT_ACCESS_SECRET: Joi.string().min(16).required(),
  JWT_REFRESH_SECRET: Joi.string().min(16).required(),
  REFRESH_TTL_DAYS: Joi.string().default('30'),

});
