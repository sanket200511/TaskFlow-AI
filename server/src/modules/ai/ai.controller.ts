import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/AppError.js';
import { aiService } from './ai.service.js';
import { generateDescriptionSchema, taskBreakdownSchema } from './ai.validation.js';

export async function breakdownController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const parsed = taskBreakdownSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid breakdown request', 400);
    }
    const result = await aiService.breakdownTask(parsed.data);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function generateDescriptionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const parsed = generateDescriptionSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid request', 400);
    }
    const result = await aiService.generateDescription(parsed.data);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function prioritizeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const result = await aiService.prioritizeTasks(req.user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function suggestionsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const result = await aiService.getSuggestions(req.user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
