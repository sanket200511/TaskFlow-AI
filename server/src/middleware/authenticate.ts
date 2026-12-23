import type { NextFunction, Request, Response } from 'express';
import {
  ACCESS_COOKIE_NAME,
  verifyAccessToken,
} from '../modules/auth/token.service.js';
import { AppError } from '../shared/AppError.js';

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[ACCESS_COOKIE_NAME] as string | undefined;

  if (!token) {
    next(new AppError('Authentication required', 401));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
    };
    next();
  } catch (error) {
    next(error);
  }
}
