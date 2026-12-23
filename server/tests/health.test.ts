import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('API Foundation', () => {
  const app = createApp();

  it('GET /api/health returns 200 with service metadata', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'taskflow-ai-api',
      environment: 'test',
    });
    expect(typeof response.body.timestamp).toBe('string');
    expect(typeof response.body.uptimeSeconds).toBe('number');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const response = await request(app).get('/api/non-existent');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      status: 'error',
    });
    expect(response.body.message).toContain('Route not found');
  });
});
