import type { Types } from 'mongoose';
import {
  RefreshSessionModel,
  type RefreshSessionDocument,
} from './models/RefreshSession.model.js';

export interface CreateSessionData {
  _id?: Types.ObjectId;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export class AuthRepository {
  async createSession(data: CreateSessionData): Promise<RefreshSessionDocument> {
    const created = await RefreshSessionModel.create({
      ...(data._id ? { _id: data._id } : {}),
      userId: data.userId,
      tokenHash: data.tokenHash,
      expiresAt: data.expiresAt,
      revokedAt: null,
      replacedBySessionId: null,
    });
    return created.toObject() as RefreshSessionDocument;
  }

  async findSessionByTokenHash(tokenHash: string): Promise<RefreshSessionDocument | null> {
    return RefreshSessionModel.findOne({ tokenHash }).lean<RefreshSessionDocument>().exec();
  }

  async revokeSession(
    sessionId: string | Types.ObjectId,
    replacedBySessionId?: string | Types.ObjectId,
  ): Promise<void> {
    await RefreshSessionModel.findByIdAndUpdate(sessionId, {
      $set: {
        revokedAt: new Date(),
        ...(replacedBySessionId ? { replacedBySessionId } : {}),
      },
    }).exec();
  }

  async revokeAllUserSessions(userId: string | Types.ObjectId): Promise<void> {
    await RefreshSessionModel.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ).exec();
  }
}

export const authRepository = new AuthRepository();
