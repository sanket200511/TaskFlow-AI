import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../shared/AppError.js';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: {
  windowMs: number;
  max: number;
  message?: string;
}) {
  const store = new Map<string, RateLimitEntry>();

  return (req: Request, _res: Response, next: NextFunction): void => {
    const key = req.user?.id ?? req.ip ?? 'anonymous';
    const now = Date.now();
    const entry = store.get(key);

    if (!entry || entry.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (entry.count >= options.max) {
      next(new AppError(options.message ?? 'Too many requests. Please try again later.', 429));
      return;
    }

    entry.count += 1;
    next();
  };
}
