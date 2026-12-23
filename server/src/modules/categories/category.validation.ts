import { z } from 'zod';

const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a valid 6-digit hex code');

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(1, 'Category name is required').max(50),
    color: hexColorSchema.default('#6366f1'),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(50).optional(),
    color: hexColorSchema.optional(),
  })
  .strict();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
