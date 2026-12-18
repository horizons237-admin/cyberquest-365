import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../index.js';

/**
 * DB-free smoke test — these endpoints never touch Postgres, so they run
 * without a database. (Full suite needs a live DB.)
 */
describe('Smoke (no DB)', () => {
  it('GET /api/health — 200', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/auth/google/enabled — 200, disabled in test env', async () => {
    const res = await request(app).get('/api/auth/google/enabled').expect(200);
    expect(res.body.enabled).toBe(false);
  });

  it('GET /api/auth/google — 404 when Google is not configured', async () => {
    const res = await request(app).get('/api/auth/google').expect(404);
    expect(res.body.error.messageKey).toBe('error.notFound');
  });

  it('GET /api/verify/:code — 400 for malformed codes (no DB hit)', async () => {
    await request(app).get('/api/verify/short').expect(400);
    await request(app).get('/api/verify/has%20space').expect(400);
    await request(app).get('/api/verify/!bad!').expect(400);
  });
});
