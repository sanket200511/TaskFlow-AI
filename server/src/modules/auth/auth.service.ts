import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/AppError.js';
import { userRepository, type UserRepository } from '../users/user.repository.js';
import { serializeUser, type SafeUser } from '../users/user.types.js';
import { authRepository, type AuthRepository } from './auth.repository.js';
import type { AuthResult } from './auth.types.js';
import type { LoginInput, RegisterInput } from './auth.validation.js';
import {
  hashToken,
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from './token.service.js';

const BCRYPT_SALT_ROUNDS = 12;

export class AuthService {
  constructor(
    private readonly users: UserRepository = userRepository,
    private readonly sessions: AuthRepository = authRepository,
  ) {}

  private async issueSessionTokens(userId: string, email: string): Promise<{
    accessToken: string;
    refreshToken: string;
    sessionId: mongoose.Types.ObjectId;
  }> {
    const sessionId = new mongoose.Types.ObjectId();
    const accessToken = signAccessToken(userId, email);
    const refreshToken = signRefreshToken(userId, sessionId.toString());
    const expiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));

    await this.sessions.createSession({
      _id: sessionId,
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt,
    });

    return { accessToken, refreshToken, sessionId };
  }

  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

    let createdUser;
    try {
      createdUser = await this.users.create({
        name: input.name,
        email: input.email,
        passwordHash,
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: number }).code === 11000
      ) {
        throw new AppError('An account with this email already exists', 409);
      }
      throw error;
    }

    const userId = createdUser._id.toString();
    const { accessToken, refreshToken } = await this.issueSessionTokens(userId, createdUser.email);

    return {
      user: serializeUser(createdUser),
      accessToken,
      refreshToken,
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmailWithPassword(input.email);
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    const userId = user._id.toString();
    const { accessToken, refreshToken } = await this.issueSessionTokens(userId, user.email);

    return {
      user: serializeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async getCurrentUser(userId: string): Promise<SafeUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    return serializeUser(user);
  }

  async refresh(refreshTokenRaw: string | undefined): Promise<AuthResult> {
    if (!refreshTokenRaw) {
      throw new AppError('Refresh token is required', 401);
    }

    const payload = verifyRefreshToken(refreshTokenRaw);
    const tokenHash = hashToken(refreshTokenRaw);
    const session = await this.sessions.findSessionByTokenHash(tokenHash);

    if (!session) {
      await this.sessions.revokeAllUserSessions(payload.sub);
      throw new AppError('Invalid refresh session', 401);
    }

    if (session.revokedAt) {
      // Refresh token reuse detected: revoke all active sessions for this user.
      await this.sessions.revokeAllUserSessions(session.userId);
      throw new AppError('Refresh token reuse detected. Please log in again.', 401);
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await this.sessions.revokeSession(session._id);
      throw new AppError('Refresh token has expired', 401);
    }

    const user = await this.users.findById(session.userId.toString());
    if (!user) {
      await this.sessions.revokeSession(session._id);
      throw new AppError('User not found', 401);
    }

    const { accessToken, refreshToken, sessionId } = await this.issueSessionTokens(
      user._id.toString(),
      user.email,
    );

    await this.sessions.revokeSession(session._id, sessionId);

    return {
      user: serializeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async logout(refreshTokenRaw: string | undefined): Promise<void> {
    if (!refreshTokenRaw) {
      return;
    }

    try {
      const tokenHash = hashToken(refreshTokenRaw);
      const session = await this.sessions.findSessionByTokenHash(tokenHash);
      if (session && !session.revokedAt) {
        await this.sessions.revokeSession(session._id);
      }
    } catch {
      // Safely ignore malformed or expired tokens during logout.
    }
  }
}

export const authService = new AuthService();
