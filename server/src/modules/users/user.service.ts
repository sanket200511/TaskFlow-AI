import { AppError } from '../../shared/AppError.js';
import { userRepository, type UserRepository } from './user.repository.js';
import { serializeUser, type SafeUser } from './user.types.js';
import type { UpdateProfileInput } from './user.validation.js';

export class UserService {
  constructor(private readonly repo: UserRepository = userRepository) {}

  async getSafeUserById(userId: string): Promise<SafeUser> {
    const user = await this.repo.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    return serializeUser(user);
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<SafeUser> {
    if (!input.name) {
      return this.getSafeUserById(userId);
    }
    const updated = await this.repo.updateNameById(userId, input.name);
    if (!updated) {
      throw new AppError('User not found', 404);
    }
    return serializeUser(updated);
  }
}

export const userService = new UserService();
