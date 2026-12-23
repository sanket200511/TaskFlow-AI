import { z } from 'zod';

export const taskBreakdownSchema = z
  .object({
    title: z.string().trim().min(2, 'Task title is required').max(200),
    description: z.string().trim().max(1000).optional(),
  })
  .strict();

export const generateDescriptionSchema = z
  .object({
    title: z.string().trim().min(2, 'Task title is required').max(200),
  })
  .strict();

export type TaskBreakdownInput = z.infer<typeof taskBreakdownSchema>;
export type GenerateDescriptionInput = z.infer<typeof generateDescriptionSchema>;
