import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../shared/AppError.js';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const isOperational = err instanceof AppError && err.isOperational;
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message =
    isOperational || env.NODE_ENV !== 'production' ? err.message : 'Internal server error';

  const payload: {
    status: 'error';
    message: string;
    stack?: string;
  } = {
    status: 'error',
    message,
  };

  if (env.NODE_ENV !== 'production' && err.stack) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}
