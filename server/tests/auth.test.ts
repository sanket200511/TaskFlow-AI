import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { env, validateEnv } from '../src/config/env.js';
import { authRepository } from '../src/modules/auth/auth.repository.js';
import type { RefreshSessionDocument } from '../src/modules/auth/models/RefreshSession.model.js';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from '../src/modules/auth/token.service.js';
import type { UserDocument } from '../src/modules/users/user.types.js';
import { userRepository } from '../src/modules/users/user.repository.js';

function createInMemoryStores() {
  const users = new Map<string, UserDocument>();
  const sessions = new Map<string, RefreshSessionDocument>();

  vi.spyOn(userRepository, 'findById').mockImplementation(async (id) => users.get(id) ?? null);
  vi.spyOn(userRepository, 'findByEmail').mockImplementation(async (email) => {
    const normalized = email.trim().toLowerCase();
    return [...users.values()].find((u) => u.email === normalized) ?? null;
  });
  vi.spyOn(userRepository, 'findByEmailWithPassword').mockImplementation(async (email) => {
    const normalized = email.trim().toLowerCase();
    return [...users.values()].find((u) => u.email === normalized) ?? null;
  });
  vi.spyOn(userRepository, 'create').mockImplementation(async (data) => {
    const normalized = data.email.trim().toLowerCase();
    if ([...users.values()].some((u) => u.email === normalized)) {
      const duplicateErr = Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
      throw duplicateErr;
    }
    const now = new Date();
    const doc: UserDocument = {
      _id: new mongoose.Types.ObjectId(),
      name: data.name.trim(),
      email: normalized,
      passwordHash: data.passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    users.set(doc._id.toString(), doc);
    return doc;
  });

  vi.spyOn(authRepository, 'createSession').mockImplementation(async (data) => {
    const doc: RefreshSessionDocument = {
      _id: data._id ?? new mongoose.Types.ObjectId(),
      userId: new mongoose.Types.ObjectId(data.userId),
      tokenHash: data.tokenHash,
      expiresAt: data.expiresAt,
      revokedAt: null,
      replacedBySessionId: null,
      createdAt: new Date(),
    };
    sessions.set(doc._id.toString(), doc);
    return doc;
  });
  vi.spyOn(authRepository, 'findSessionByTokenHash').mockImplementation(async (tokenHash) => {
    return [...sessions.values()].find((s) => s.tokenHash === tokenHash) ?? null;
  });
  vi.spyOn(authRepository, 'revokeSession').mockImplementation(
    async (sessionId, replacedBySessionId) => {
      const doc = sessions.get(sessionId.toString());
      if (doc) {
        doc.revokedAt = new Date();
        doc.replacedBySessionId = replacedBySessionId
          ? new mongoose.Types.ObjectId(replacedBySessionId.toString())
          : null;
      }
    },
  );
  vi.spyOn(authRepository, 'revokeAllUserSessions').mockImplementation(async (userId) => {
    for (const doc of sessions.values()) {
      if (doc.userId.toString() === userId.toString() && !doc.revokedAt) {
        doc.revokedAt = new Date();
      }
    }
  });

  return { users, sessions };
}

function getCookieMap(setCookieHeader: string[] | string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  for (const raw of cookies) {
    const [pair] = raw.split(';');
    const idx = pair.indexOf('=');
    if (idx > 0) {
      map.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
    }
  }
  return map;
}

describe('Environment validation (production hardening)', () => {
  it('rejects missing secrets and insecure cookies in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        COOKIE_SECURE: 'false',
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('rejects placeholder secrets in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'replace-with-a-strong-random-access-secret-min-32-chars',
        JWT_REFRESH_SECRET: 'a-very-strong-unique-refresh-secret-value-123456',
        COOKIE_SECURE: 'true',
      }),
    ).toThrow(/placeholder/);
  });

  it('accepts valid distinct secrets and COOKIE_SECURE=true in production', () => {
    const validated = validateEnv({
      NODE_ENV: 'production',
      JWT_ACCESS_SECRET: 'prod-access-secret-value-that-is-over-32-characters-long',
      JWT_REFRESH_SECRET: 'prod-refresh-secret-value-that-is-over-32-characters-long',
      COOKIE_SECURE: 'true',
    });
    expect(validated.COOKIE_SECURE).toBe(true);
    expect(validated.COOKIE_DOMAIN).toBeUndefined();
  });
});

describe('Authentication & Security API', () => {
  const app = createApp();
  let stores: ReturnType<typeof createInMemoryStores>;

  beforeEach(() => {
    vi.restoreAllMocks();
    stores = createInMemoryStores();
  });

  it('registers a user, hashes password with bcrypt, sets HttpOnly cookies, and hides passwordHash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Origin', 'http://localhost:5173')
      .send({
        name: 'Alice Example',
        email: '  Alice@Example.com ',
        password: 'Password123',
      });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Alice Example',
      email: 'alice@example.com',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.accessToken).toBeUndefined();
    expect(res.body.refreshToken).toBeUndefined();

    const storedUser = [...stores.users.values()][0];
    expect(storedUser.passwordHash).not.toBe('Password123');
    expect(await bcrypt.compare('Password123', storedUser.passwordHash)).toBe(true);

    const setCookies = res.headers['set-cookie'] as unknown as string[];
    expect(setCookies.some((c) => c.includes(`${ACCESS_COOKIE_NAME}=`) && c.includes('HttpOnly'))).toBe(true);
    expect(setCookies.some((c) => c.includes(`${REFRESH_COOKIE_NAME}=`) && c.includes('HttpOnly'))).toBe(true);
  });

  it('rejects duplicate email registration and invalid input', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'Password123' });

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice Two', email: 'ALICE@example.com', password: 'Password123' });
    expect(duplicate.status).toBe(409);

    const weakPassword = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'bob@example.com', password: 'weak' });
    expect(weakPassword.status).toBe(400);
  });

  it('logs in with valid credentials and rejects invalid credentials generically', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'Password123' });

    const badPass = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'WrongPassword1' });
    expect(badPass.status).toBe(401);
    expect(badPass.body.message).toBe('Invalid email or password');

    const badEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123' });
    expect(badEmail.status).toBe(401);
    expect(badEmail.body.message).toBe('Invalid email or password');

    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'Password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe('alice@example.com');
  });

  it('protects GET /api/auth/me and rejects missing or expired access tokens', async () => {
    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: new mongoose.Types.ObjectId().toString(), email: 'a@b.com', type: 'access' },
      env.JWT_ACCESS_SECRET,
      { algorithm: 'HS256', expiresIn: -10 },
    );
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${ACCESS_COOKIE_NAME}=${expiredToken}`]);
    expect(expired.status).toBe(401);

    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'Password123' });
    const cookies = getCookieMap(reg.headers['set-cookie']);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${ACCESS_COOKIE_NAME}=${cookies.get(ACCESS_COOKIE_NAME)}`]);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('alice@example.com');
  });

  it('rotates refresh tokens and revokes all sessions on reuse detection', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'Password123' });
    const initialCookies = getCookieMap(reg.headers['set-cookie']);
    const firstRefresh = initialCookies.get(REFRESH_COOKIE_NAME)!;

    const refreshed = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`${REFRESH_COOKIE_NAME}=${firstRefresh}`]);
    expect(refreshed.status).toBe(200);
    const rotatedCookies = getCookieMap(refreshed.headers['set-cookie']);
    const secondRefresh = rotatedCookies.get(REFRESH_COOKIE_NAME)!;
    expect(secondRefresh).not.toBe(firstRefresh);

    // Reusing the old refresh token should fail and revoke all active sessions.
    const reused = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`${REFRESH_COOKIE_NAME}=${firstRefresh}`]);
    expect(reused.status).toBe(401);

    const afterReuse = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`${REFRESH_COOKIE_NAME}=${secondRefresh}`]);
    expect(afterReuse.status).toBe(401);
  });

  it('revokes session on logout and rejects subsequent refresh', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'Password123' });
    const cookies = getCookieMap(reg.headers['set-cookie']);
    const refreshToken = cookies.get(REFRESH_COOKIE_NAME)!;

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [`${REFRESH_COOKIE_NAME}=${refreshToken}`]);
    expect(logout.status).toBe(200);

    const afterLogout = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`${REFRESH_COOKIE_NAME}=${refreshToken}`]);
    expect(afterLogout.status).toBe(401);
  });

  it('rejects untrusted origins via CSRF protection', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Origin', 'https://evil.example.com')
      .send({ email: 'alice@example.com', password: 'Password123' });
    expect(res.status).toBe(403);
    expect(res.body.message).toContain('CSRF');
  });
});
