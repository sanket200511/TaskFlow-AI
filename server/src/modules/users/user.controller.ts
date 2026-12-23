import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import { userService } from './user.service.js';
import { updateProfileSchema } from './user.validation.js';

export async function getMeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    const user = await userService.getSafeUserById(req.user.id);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
}

export async function updateMeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid profile payload', 400);
    }
    const user = await userService.updateProfile(req.user.id, parsed.data);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
}
