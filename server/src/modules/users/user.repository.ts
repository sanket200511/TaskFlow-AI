import { UserModel } from './models/User.model.js';
import type { UserDocument } from './user.types.js';

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

export class UserRepository {
  async findById(id: string): Promise<UserDocument | null> {
    return UserModel.findById(id).lean<UserDocument>().exec();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return UserModel.findOne({ email: email.trim().toLowerCase() }).lean<UserDocument>().exec();
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return UserModel.findOne({ email: email.trim().toLowerCase() })
      .select('+passwordHash')
      .lean<UserDocument>()
      .exec();
  }

  async create(data: CreateUserData): Promise<UserDocument> {
    const created = await UserModel.create({
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      passwordHash: data.passwordHash,
    });
    return created.toObject() as UserDocument;
  }

  async updateNameById(id: string, name: string): Promise<UserDocument | null> {
    return UserModel.findByIdAndUpdate(
      id,
      { $set: { name: name.trim() } },
      { new: true, runValidators: true },
    )
      .lean<UserDocument>()
      .exec();
  }
}

export const userRepository = new UserRepository();
