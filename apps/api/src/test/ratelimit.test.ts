import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../index.js';

describe('Submit rate limit', () => {
  it('throttles flag submissions after 10 per minute', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      const res = await request(app).post('/api/labs/Q001/submit').send({ flag: `CQ365{guess${i}}` });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});
