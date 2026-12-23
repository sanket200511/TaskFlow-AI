import { z } from 'zod';

export const taskStatusSchema = z.enum(['todo', 'in_progress', 'completed']);
export const taskPrioritySchema = z.enum(['low', 'medium', 'high']);

const nullableDateSchema = z
  .union([z.string().datetime({ offset: true }), z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    return new Date(value);
  });

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(200),
    description: z.string().trim().max(2000).default(''),
    status: taskStatusSchema.default('todo'),
    priority: taskPrioritySchema.default('medium'),
    categoryId: z.string().nullable().optional(),
    dueDate: nullableDateSchema,
  })
  .strict();

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    categoryId: z.string().nullable().optional(),
    dueDate: nullableDateSchema,
  })
  .strict();

export const listTasksQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  categoryId: z.string().trim().optional(),
  dueBefore: z.string().optional(),
  dueAfter: z.string().optional(),
  sortBy: z.enum(['createdAt', 'dueDate', 'priority', 'title', 'updatedAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
