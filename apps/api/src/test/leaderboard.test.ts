import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../index.js';

describe('Leaderboard', () => {
  it('GET /api/leaderboard?scope=all — returns ranked entries', async () => {
    const res = await request(app).get('/api/leaderboard?scope=all&limit=10').expect(200);

    expect(res.body.scope).toBe('all');
    expect(Array.isArray(res.body.entries)).toBe(true);

    if (res.body.entries.length >= 2) {
      expect(res.body.entries[0].rank).toBe(1);
      expect(res.body.entries[0].xp).toBeGreaterThanOrEqual(res.body.entries[1].xp);
      expect(res.body.entries[0].grade).toBeDefined();
      expect(res.body.entries[0].grade.labelKey).toMatch(/^grade\./);
    }
  });

  it('GET /api/leaderboard?scope=month — includes variation field', async () => {
    const year = new Date().getUTCFullYear();
    const month = new Date().getUTCMonth() + 1;
    const res = await request(app)
      .get(`/api/leaderboard?scope=month&year=${year}&month=${month}&limit=10`)
      .expect(200);

    expect(res.body.scope).toBe('month');
    expect(res.body.year).toBe(year);
    expect(res.body.month).toBe(month);
    expect(Array.isArray(res.body.entries)).toBe(true);

    for (const entry of res.body.entries) {
      expect(entry).toHaveProperty('variation');
      expect(entry).toHaveProperty('pseudo');
      expect(entry).toHaveProperty('xp');
      expect(entry).toHaveProperty('labsDone');
      expect(entry).toHaveProperty('grade');
    }
  });

  it('GET /api/leaderboard?scope=year — aggregates yearly XP', async () => {
    const year = 2025;
    const res = await request(app)
      .get(`/api/leaderboard?scope=year&year=${year}&limit=10`)
      .expect(200);

    expect(res.body.scope).toBe('year');
    expect(res.body.year).toBe(year);
    expect(Array.isArray(res.body.entries)).toBe(true);
  });
});
