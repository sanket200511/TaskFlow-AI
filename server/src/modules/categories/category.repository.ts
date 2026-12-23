import mongoose from 'mongoose';
import { CategoryModel } from './models/Category.model.js';
import type { CategoryDocument } from './category.types.js';
import type { CreateCategoryInput, UpdateCategoryInput } from './category.validation.js';

export class CategoryRepository {
  async listByUser(userId: string): Promise<CategoryDocument[]> {
    return CategoryModel.find({ userId }).sort({ name: 1 }).lean<CategoryDocument[]>().exec();
  }

  async findByIdAndUser(id: string, userId: string): Promise<CategoryDocument | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    return CategoryModel.findOne({ _id: id, userId }).lean<CategoryDocument>().exec();
  }

  async create(userId: string, data: CreateCategoryInput): Promise<CategoryDocument> {
    const created = await CategoryModel.create({
      userId,
      name: data.name.trim(),
      color: data.color,
    });
    return created.toObject() as CategoryDocument;
  }

  async update(
    id: string,
    userId: string,
    data: UpdateCategoryInput,
  ): Promise<CategoryDocument | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    return CategoryModel.findOneAndUpdate(
      { _id: id, userId },
      { $set: data },
      { new: true, runValidators: true },
    )
      .lean<CategoryDocument>()
      .exec();
  }

  async delete(id: string, userId: string): Promise<CategoryDocument | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    return CategoryModel.findOneAndDelete({ _id: id, userId }).lean<CategoryDocument>().exec();
  }
}

export const categoryRepository = new CategoryRepository();
