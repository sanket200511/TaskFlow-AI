import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { categoryRepository } from '../src/modules/categories/category.repository.js';
import type { CategoryDocument } from '../src/modules/categories/category.types.js';
import { taskRepository } from '../src/modules/tasks/task.repository.js';
import type { TaskDocument } from '../src/modules/tasks/task.types.js';
import * as aiProvider from '../src/modules/ai/ai.provider.js';
import {
  ACCESS_COOKIE_NAME,
  signAccessToken,
} from '../src/modules/auth/token.service.js';

function setupStores() {
  const categories = new Map<string, CategoryDocument>();
  const tasks = new Map<string, TaskDocument>();

  vi.spyOn(categoryRepository, 'listByUser').mockImplementation(async (userId) =>
    [...categories.values()].filter((c) => c.userId.toString() === userId),
  );
  vi.spyOn(categoryRepository, 'findByIdAndUser').mockImplementation(async (id, userId) => {
    const c = categories.get(id);
    return c && c.userId.toString() === userId ? c : null;
  });
  vi.spyOn(categoryRepository, 'create').mockImplementation(async (userId, data) => {
    const now = new Date();
    const doc: CategoryDocument = {
      _id: new mongoose.Types.ObjectId(),
      userId: new mongoose.Types.ObjectId(userId),
      name: data.name,
      color: data.color,
      createdAt: now,
      updatedAt: now,
    };
    categories.set(doc._id.toString(), doc);
    return doc;
  });
  vi.spyOn(categoryRepository, 'delete').mockImplementation(async (id, userId) => {
    const c = categories.get(id);
    if (!c || c.userId.toString() !== userId) return null;
    categories.delete(id);
    return c;
  });

  vi.spyOn(taskRepository, 'listByUser').mockImplementation(async (userId, query) => {
    let list = [...tasks.values()].filter((t) => t.userId.toString() === userId);
    if (query.status) list = list.filter((t) => t.status === query.status);
    if (query.priority) list = list.filter((t) => t.priority === query.priority);
    if (query.search) {
      const s = query.search.toLowerCase();
      list = list.filter((t) => t.title.toLowerCase().includes(s));
    }
    return { items: list, total: list.length };
  });
  vi.spyOn(taskRepository, 'findAllByUser').mockImplementation(async (userId) =>
    [...tasks.values()].filter((t) => t.userId.toString() === userId),
  );
  vi.spyOn(taskRepository, 'findByIdAndUser').mockImplementation(async (id, userId) => {
    const t = tasks.get(id);
    return t && t.userId.toString() === userId ? t : null;
  });
  vi.spyOn(taskRepository, 'create').mockImplementation(async (userId, data) => {
    const now = new Date();
    const doc: TaskDocument = {
      _id: new mongoose.Types.ObjectId(),
      userId: new mongoose.Types.ObjectId(userId),
      categoryId: data.categoryId ? new mongoose.Types.ObjectId(data.categoryId) : null,
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      dueDate: data.dueDate ?? null,
      completedAt: data.completedAt,
      createdAt: now,
      updatedAt: now,
    };
    tasks.set(doc._id.toString(), doc);
    return doc;
  });
  vi.spyOn(taskRepository, 'update').mockImplementation(async (id, userId, data) => {
    const t = tasks.get(id);
    if (!t || t.userId.toString() !== userId) return null;
    const updated: TaskDocument = {
      ...t,
      ...data,
      categoryId:
        data.categoryId === undefined
          ? t.categoryId
          : data.categoryId
            ? new mongoose.Types.ObjectId(data.categoryId)
            : null,
      updatedAt: new Date(),
    };
    tasks.set(id, updated);
    return updated;
  });
  vi.spyOn(taskRepository, 'delete').mockImplementation(async (id, userId) => {
    const t = tasks.get(id);
    if (!t || t.userId.toString() !== userId) return null;
    tasks.delete(id);
    return t;
  });
  vi.spyOn(taskRepository, 'clearCategoryReferences').mockImplementation(async (categoryId, userId) => {
    for (const [id, t] of tasks.entries()) {
      if (t.userId.toString() === userId && t.categoryId?.toString() === categoryId) {
        tasks.set(id, { ...t, categoryId: null });
      }
    }
  });

  return { categories, tasks };
}

describe('Tasks, Categories & AI APIs', () => {
  const app = createApp();
  const userA = new mongoose.Types.ObjectId().toString();
  const userB = new mongoose.Types.ObjectId().toString();
  const cookieA = [`${ACCESS_COOKIE_NAME}=${signAccessToken(userA, 'a@example.com')}`];
  const cookieB = [`${ACCESS_COOKIE_NAME}=${signAccessToken(userB, 'b@example.com')}`];

  beforeEach(() => {
    vi.restoreAllMocks();
    setupStores();
    vi.spyOn(aiProvider, 'callGeminiIfConfigured').mockResolvedValue(null);
  });

  it('rejects unauthenticated access to protected endpoints', async () => {
    expect((await request(app).get('/api/tasks')).status).toBe(401);
    expect((await request(app).get('/api/categories')).status).toBe(401);
    expect((await request(app).get('/api/ai/suggestions')).status).toBe(401);
  });

  it('supports full category and task CRUD with user ownership isolation', async () => {
    const catRes = await request(app)
      .post('/api/categories')
      .set('Cookie', cookieA)
      .send({ name: 'Work', color: '#6366f1' });
    expect(catRes.status).toBe(201);
    const catId = catRes.body.category.id as string;

    const createTask = await request(app)
      .post('/api/tasks')
      .set('Cookie', cookieA)
      .send({
        title: 'Ship TaskFlow AI',
        priority: 'high',
        status: 'todo',
        categoryId: catId,
      });
    expect(createTask.status).toBe(201);
    const taskId = createTask.body.task.id as string;

    // User B cannot view, update, or delete User A's task
    expect((await request(app).get(`/api/tasks/${taskId}`).set('Cookie', cookieB)).status).toBe(404);
    expect(
      (
        await request(app)
          .patch(`/api/tasks/${taskId}`)
          .set('Cookie', cookieB)
          .send({ status: 'completed' })
      ).status,
    ).toBe(404);
    expect((await request(app).delete(`/api/tasks/${taskId}`).set('Cookie', cookieB)).status).toBe(404);

    // User A can update status to completed
    const patchRes = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Cookie', cookieA)
      .send({ status: 'completed' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.task.status).toBe('completed');
    expect(patchRes.body.task.completedAt).toBeTruthy();

    // Deleting category clears category reference on task
    const delCat = await request(app).delete(`/api/categories/${catId}`).set('Cookie', cookieA);
    expect(delCat.status).toBe(200);
    const getTask = await request(app).get(`/api/tasks/${taskId}`).set('Cookie', cookieA);
    expect(getTask.body.task.categoryId).toBeNull();
  });

  it('returns structured AI task breakdown and prioritization recommendations', async () => {
    await request(app)
      .post('/api/tasks')
      .set('Cookie', cookieA)
      .send({ title: 'Prepare demo', priority: 'high', status: 'in_progress' });

    const breakdown = await request(app)
      .post('/api/ai/breakdown')
      .set('Cookie', cookieA)
      .send({ title: 'Launch MVP' });
    expect(breakdown.status).toBe(200);
    expect(Array.isArray(breakdown.body.subtasks)).toBe(true);
    expect(breakdown.body.subtasks.length).toBeGreaterThan(0);

    const prio = await request(app).get('/api/ai/prioritize').set('Cookie', cookieA);
    expect(prio.status).toBe(200);
    expect(prio.body.recommendations.length).toBe(1);
    expect(prio.body.recommendations[0].title).toBe('Prepare demo');
  });
});
