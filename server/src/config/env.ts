import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config();

const PLACEHOLDER_SECRETS = new Set([
  'replace-with-a-strong-random-access-secret-min-32-chars',
  'replace-with-a-strong-random-refresh-secret-min-32-chars',
  'dev-only-access-secret-change-in-prod',
  'dev-only-refresh-secret-change-in-prod',
  'changeme',
  'secret',
  'password',
]);

const DEV_ACCESS_FALLBACK = 'taskflow-local-dev-access-secret-not-for-production-32ch';
const DEV_REFRESH_FALLBACK = 'taskflow-local-dev-refresh-secret-not-for-production-32ch';

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default('mongodb://localhost:27017/taskflow-ai'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  CSRF_TRUSTED_ORIGINS: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().optional(),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
});

export interface AppEnv {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  MONGODB_URI: string;
  CORS_ORIGIN: string;
  CSRF_TRUSTED_ORIGINS: string[];
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_ACCESS_EXPIRES_IN: string;
  JWT_REFRESH_EXPIRES_IN: string;
  COOKIE_DOMAIN?: string;
  COOKIE_SECURE: boolean;
  COOKIE_SAME_SITE: 'lax' | 'strict' | 'none';
  GEMINI_API_KEY?: string;
  GEMINI_MODEL: string;
}

export function validateEnv(input: NodeJS.ProcessEnv): AppEnv {
  const parsed = rawEnvSchema.safeParse(input);
  if (!parsed.success) {
    const fields = Object.keys(parsed.error.flatten().fieldErrors);
    throw new Error(`Invalid environment configuration for fields: ${fields.join(', ')}`);
  }

  const data = parsed.data;
  const isProd = data.NODE_ENV === 'production';

  const accessSecret = data.JWT_ACCESS_SECRET ?? (isProd ? '' : DEV_ACCESS_FALLBACK);
  const refreshSecret = data.JWT_REFRESH_SECRET ?? (isProd ? '' : DEV_REFRESH_FALLBACK);

  const errors: string[] = [];

  if (isProd) {
    if (!data.JWT_ACCESS_SECRET) {
      errors.push('JWT_ACCESS_SECRET is required in production');
    } else if (data.JWT_ACCESS_SECRET.length < 32) {
      errors.push('JWT_ACCESS_SECRET must be at least 32 characters in production');
    } else if (PLACEHOLDER_SECRETS.has(data.JWT_ACCESS_SECRET.toLowerCase())) {
      errors.push('JWT_ACCESS_SECRET must not use a placeholder value in production');
    }

    if (!data.JWT_REFRESH_SECRET) {
      errors.push('JWT_REFRESH_SECRET is required in production');
    } else if (data.JWT_REFRESH_SECRET.length < 32) {
      errors.push('JWT_REFRESH_SECRET must be at least 32 characters in production');
    } else if (PLACEHOLDER_SECRETS.has(data.JWT_REFRESH_SECRET.toLowerCase())) {
      errors.push('JWT_REFRESH_SECRET must not use a placeholder value in production');
    }

    if (accessSecret && refreshSecret && accessSecret === refreshSecret) {
      errors.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct in production');
    }

    if (data.COOKIE_SECURE !== true) {
      errors.push('COOKIE_SECURE must be true in production');
    }
  } else {
    if (accessSecret.length < 16) {
      errors.push('JWT_ACCESS_SECRET must be at least 16 characters');
    }
    if (refreshSecret.length < 16) {
      errors.push('JWT_REFRESH_SECRET must be at least 16 characters');
    }
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed: ${errors.join('; ')}`);
  }

  const corsOrigins = data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const csrfOrigins = (data.CSRF_TRUSTED_ORIGINS ?? data.CORS_ORIGIN)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const cookieDomain = data.COOKIE_DOMAIN?.trim() || undefined;

  return {
    NODE_ENV: data.NODE_ENV,
    PORT: data.PORT,
    MONGODB_URI: data.MONGODB_URI,
    CORS_ORIGIN: data.CORS_ORIGIN,
    CSRF_TRUSTED_ORIGINS: csrfOrigins.length > 0 ? csrfOrigins : corsOrigins,
    JWT_ACCESS_SECRET: accessSecret,
    JWT_REFRESH_SECRET: refreshSecret,
    JWT_ACCESS_EXPIRES_IN: data.JWT_ACCESS_EXPIRES_IN,
    JWT_REFRESH_EXPIRES_IN: data.JWT_REFRESH_EXPIRES_IN,
    COOKIE_DOMAIN: cookieDomain,
    COOKIE_SECURE: data.COOKIE_SECURE ?? isProd,
    COOKIE_SAME_SITE: data.COOKIE_SAME_SITE ?? 'lax',
    GEMINI_API_KEY: data.GEMINI_API_KEY?.trim() || undefined,
    GEMINI_MODEL: data.GEMINI_MODEL,
  };
}

let cachedEnv: AppEnv;

try {
  cachedEnv = validateEnv(process.env);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Invalid environment configuration');
  process.exit(1);
}

export const env = cachedEnv;

export const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
