import { AppError } from '../../shared/AppError.js';
import { taskRepository } from '../tasks/task.repository.js';
import { categoryRepository, type CategoryRepository } from './category.repository.js';
import { serializeCategory, type SafeCategory } from './category.types.js';
import type { CreateCategoryInput, UpdateCategoryInput } from './category.validation.js';

export class CategoryService {
  constructor(private readonly repo: CategoryRepository = categoryRepository) {}

  async list(userId: string): Promise<SafeCategory[]> {
    const items = await this.repo.listByUser(userId);
    return items.map(serializeCategory);
  }

  async create(userId: string, input: CreateCategoryInput): Promise<SafeCategory> {
    try {
      const created = await this.repo.create(userId, input);
      return serializeCategory(created);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: number }).code === 11000
      ) {
        throw new AppError('A category with this name already exists', 409);
      }
      throw error;
    }
  }

  async update(
    id: string,
    userId: string,
    input: UpdateCategoryInput,
  ): Promise<SafeCategory> {
    try {
      const updated = await this.repo.update(id, userId, input);
      if (!updated) {
        throw new AppError('Category not found', 404);
      }
      return serializeCategory(updated);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: number }).code === 11000
      ) {
        throw new AppError('A category with this name already exists', 409);
      }
      throw error;
    }
  }

  async remove(id: string, userId: string): Promise<void> {
    const deleted = await this.repo.delete(id, userId);
    if (!deleted) {
      throw new AppError('Category not found', 404);
    }
    await taskRepository.clearCategoryReferences(id, userId);
  }
}

export const categoryService = new CategoryService();
