import crypto from 'node:crypto';
import type { CookieOptions } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/AppError.js';
import type { AccessTokenPayload, RefreshTokenPayload } from './auth.types.js';

export const ACCESS_COOKIE_NAME = 'taskflow_access_token';
export const REFRESH_COOKIE_NAME = 'taskflow_refresh_token';
export const JWT_ALGORITHM = 'HS256' as const;

export function parseDurationToMs(duration: string): number {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());
  if (!match) {
    throw new Error(`Invalid duration format: ${duration}`);
  }
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(userId: string, email: string): string {
  const payload: AccessTokenPayload = {
    sub: userId,
    email,
    type: 'access',
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function signRefreshToken(userId: string, sessionId: string): string {
  const payload: RefreshTokenPayload = {
    sub: userId,
    sid: sessionId,
    jti: crypto.randomBytes(16).toString('hex'),
    type: 'refresh',
  };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: [JWT_ALGORITHM],
    }) as Partial<AccessTokenPayload>;

    if (decoded.type !== 'access' || typeof decoded.sub !== 'string' || typeof decoded.email !== 'string') {
      throw new AppError('Invalid access token', 401);
    }

    return decoded as AccessTokenPayload;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired access token', 401);
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      algorithms: [JWT_ALGORITHM],
    }) as Partial<RefreshTokenPayload>;

    if (
      decoded.type !== 'refresh' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.sid !== 'string' ||
      typeof decoded.jti !== 'string'
    ) {
      throw new AppError('Invalid refresh token', 401);
    }

    return decoded as RefreshTokenPayload;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired refresh token', 401);
  }
}

function getBaseCookieOptions(): CookieOptions {
  const options: CookieOptions = {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  };
  if (env.COOKIE_DOMAIN) {
    options.domain = env.COOKIE_DOMAIN;
  }
  return options;
}

export function getAccessCookieOptions(): CookieOptions {
  return {
    ...getBaseCookieOptions(),
    maxAge: parseDurationToMs(env.JWT_ACCESS_EXPIRES_IN),
  };
}

export function getRefreshCookieOptions(): CookieOptions {
  return {
    ...getBaseCookieOptions(),
    path: '/api/auth',
    maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  };
}

export function getClearAccessCookieOptions(): CookieOptions {
  return getBaseCookieOptions();
}

export function getClearRefreshCookieOptions(): CookieOptions {
  return {
    ...getBaseCookieOptions(),
    path: '/api/auth',
  };
}
