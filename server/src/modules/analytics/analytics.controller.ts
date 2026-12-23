import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/AppError.js';
import { analyticsService } from './analytics.service.js';

export async function getOverviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const data = await analyticsService.getOverview(req.user.id);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function getProductivityController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const data = await analyticsService.getProductivity(req.user.id);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function getDistributionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const data = await analyticsService.getDistribution(req.user.id);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}
