import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/AppError.js';
import { categoryService } from './category.service.js';
import { createCategorySchema, updateCategorySchema } from './category.validation.js';

export async function listCategoriesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const categories = await categoryService.list(req.user.id);
    res.status(200).json({ categories });
  } catch (error) {
    next(error);
  }
}

export async function createCategoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const parsed = createCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid category payload', 400);
    }
    const category = await categoryService.create(req.user.id, parsed.data);
    res.status(201).json({ category });
  } catch (error) {
    next(error);
  }
}

export async function updateCategoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const parsed = updateCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid category payload', 400);
    }
    const category = await categoryService.update(req.params.id, req.user.id, parsed.data);
    res.status(200).json({ category });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    await categoryService.remove(req.params.id, req.user.id);
    res.status(200).json({ message: 'Category deleted successfully' });
  } catch (error) {
    next(error);
  }
}
