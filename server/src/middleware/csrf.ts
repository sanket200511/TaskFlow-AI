import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../shared/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getOriginFromReferer(referer: string | undefined): string | null {
  if (!referer) {
    return null;
  }
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const originHeader = req.get('origin');
  const refererOrigin = getOriginFromReferer(req.get('referer'));
  const requestOrigin = originHeader ?? refererOrigin;

  if (!requestOrigin) {
    // Allow non-browser test clients without Origin/Referer only outside production.
    if (env.NODE_ENV === 'production') {
      next(new AppError('CSRF protection: missing Origin header', 403));
      return;
    }
    next();
    return;
  }

  if (!env.CSRF_TRUSTED_ORIGINS.includes(requestOrigin)) {
    next(new AppError(`CSRF protection: untrusted origin ${requestOrigin}`, 403));
    return;
  }

  next();
}
