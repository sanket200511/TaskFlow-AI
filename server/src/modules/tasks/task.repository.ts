import mongoose, { type FilterQuery } from 'mongoose';
import { TaskModel } from './models/Task.model.js';
import type { TaskDocument } from './task.types.js';
import type { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './task.validation.js';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class TaskRepository {
  async listByUser(
    userId: string,
    query: ListTasksQuery,
  ): Promise<{ items: TaskDocument[]; total: number }> {
    const filter: FilterQuery<TaskDocument> = { userId };

    if (query.status) {
      filter.status = query.status;
    }
    if (query.priority) {
      filter.priority = query.priority;
    }
    if (query.categoryId) {
      if (query.categoryId === 'none') {
        filter.categoryId = null;
      } else if (mongoose.isValidObjectId(query.categoryId)) {
        filter.categoryId = query.categoryId;
      } else {
        return { items: [], total: 0 };
      }
    }
    if (query.search) {
      const safeRegex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ title: safeRegex }, { description: safeRegex }];
    }
    if (query.dueBefore || query.dueAfter) {
      const range: Record<string, Date> = {};
      if (query.dueAfter) {
        const after = new Date(query.dueAfter);
        if (!Number.isNaN(after.getTime())) range.$gte = after;
      }
      if (query.dueBefore) {
        const before = new Date(query.dueBefore);
        if (!Number.isNaN(before.getTime())) range.$lte = before;
      }
      if (Object.keys(range).length > 0) {
        filter.dueDate = range;
      }
    }

    const skip = (query.page - 1) * query.limit;
    const sortDir = query.sortOrder === 'asc' ? 1 : -1;
    const sort: Record<string, 1 | -1> = { [query.sortBy]: sortDir };

    const [items, total] = await Promise.all([
      TaskModel.find(filter).sort(sort).skip(skip).limit(query.limit).lean<TaskDocument[]>().exec(),
      TaskModel.countDocuments(filter).exec(),
    ]);

    return { items, total };
  }

  async findAllByUser(userId: string, limit = 100): Promise<TaskDocument[]> {
    return TaskModel.find({ userId })
      .sort({ dueDate: 1, createdAt: -1 })
      .limit(limit)
      .lean<TaskDocument[]>()
      .exec();
  }

  async findByIdAndUser(id: string, userId: string): Promise<TaskDocument | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    return TaskModel.findOne({ _id: id, userId }).lean<TaskDocument>().exec();
  }

  async create(
    userId: string,
    data: CreateTaskInput & { completedAt: Date | null },
  ): Promise<TaskDocument> {
    const created = await TaskModel.create({
      userId,
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      categoryId: data.categoryId ?? null,
      dueDate: data.dueDate ?? null,
      completedAt: data.completedAt,
    });
    return created.toObject() as TaskDocument;
  }

  async update(
    id: string,
    userId: string,
    data: UpdateTaskInput & { completedAt?: Date | null },
  ): Promise<TaskDocument | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    return TaskModel.findOneAndUpdate(
      { _id: id, userId },
      { $set: data },
      { new: true, runValidators: true },
    )
      .lean<TaskDocument>()
      .exec();
  }

  async delete(id: string, userId: string): Promise<TaskDocument | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    return TaskModel.findOneAndDelete({ _id: id, userId }).lean<TaskDocument>().exec();
  }

  async clearCategoryReferences(categoryId: string, userId: string): Promise<void> {
    if (!mongoose.isValidObjectId(categoryId)) {
      return;
    }
    await TaskModel.updateMany({ userId, categoryId }, { $set: { categoryId: null } }).exec();
  }
}

export const taskRepository = new TaskRepository();
