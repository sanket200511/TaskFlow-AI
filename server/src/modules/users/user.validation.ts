import { z } from 'zod';

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const userNameSchema = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(100, 'Name must be at most 100 characters');

export const userEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Please provide a valid email address')
  .max(254, 'Email must be at most 254 characters');

export const updateProfileSchema = z
  .object({
    name: userNameSchema.optional(),
  })
  .strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
