import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/AppError.js';
import { taskService } from './task.service.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from './task.validation.js';

export async function listTasksController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const parsed = listTasksQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid query parameters', 400);
    }
    const result = await taskService.list(req.user.id, parsed.data);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getTaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const task = await taskService.getById(req.params.id, req.user.id);
    res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
}

export async function createTaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const parsed = createTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid task payload', 400);
    }
    const task = await taskService.create(req.user.id, parsed.data);
    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
}

export async function updateTaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid task payload', 400);
    }
    const task = await taskService.update(req.params.id, req.user.id, parsed.data);
    res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
}

export async function deleteTaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    await taskService.remove(req.params.id, req.user.id);
    res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
}
