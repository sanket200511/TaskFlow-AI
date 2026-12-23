import { AppError } from '../../shared/AppError.js';
import { categoryRepository } from '../categories/category.repository.js';
import { taskRepository, type TaskRepository } from './task.repository.js';
import { serializeTask, type PaginatedTasks, type SafeTask } from './task.types.js';
import type { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './task.validation.js';

export class TaskService {
  constructor(private readonly repo: TaskRepository = taskRepository) {}

  private async verifyCategoryOwnership(
    categoryId: string | null | undefined,
    userId: string,
  ): Promise<void> {
    if (!categoryId) return;
    const category = await categoryRepository.findByIdAndUser(categoryId, userId);
    if (!category) {
      throw new AppError('Category not found', 404);
    }
  }

  async list(userId: string, query: ListTasksQuery): Promise<PaginatedTasks> {
    const { items, total } = await this.repo.listByUser(userId, query);
    return {
      items: items.map(serializeTask),
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async getById(id: string, userId: string): Promise<SafeTask> {
    const task = await this.repo.findByIdAndUser(id, userId);
    if (!task) {
      throw new AppError('Task not found', 404);
    }
    return serializeTask(task);
  }

  async create(userId: string, input: CreateTaskInput): Promise<SafeTask> {
    await this.verifyCategoryOwnership(input.categoryId, userId);
    const completedAt = input.status === 'completed' ? new Date() : null;
    const created = await this.repo.create(userId, { ...input, completedAt });
    return serializeTask(created);
  }

  async update(id: string, userId: string, input: UpdateTaskInput): Promise<SafeTask> {
    const existing = await this.repo.findByIdAndUser(id, userId);
    if (!existing) {
      throw new AppError('Task not found', 404);
    }

    if (input.categoryId !== undefined) {
      await this.verifyCategoryOwnership(input.categoryId, userId);
    }

    const updatePayload: UpdateTaskInput & { completedAt?: Date | null } = { ...input };
    if (input.status !== undefined) {
      if (input.status === 'completed' && existing.status !== 'completed') {
        updatePayload.completedAt = new Date();
      } else if (input.status !== 'completed' && existing.status === 'completed') {
        updatePayload.completedAt = null;
      }
    }

    const updated = await this.repo.update(id, userId, updatePayload);
    if (!updated) {
      throw new AppError('Task not found', 404);
    }
    return serializeTask(updated);
  }

  async remove(id: string, userId: string): Promise<void> {
    const deleted = await this.repo.delete(id, userId);
    if (!deleted) {
      throw new AppError('Task not found', 404);
    }
  }
}

export const taskService = new TaskService();
