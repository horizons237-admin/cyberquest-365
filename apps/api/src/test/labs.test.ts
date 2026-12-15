import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../index.js';
import { prisma } from '../config/prisma.js';

const EMAIL = `labtest_${Date.now()}@questers.dev`;
const PSEUDO = `LabT${Date.now().toString(36).slice(-6)}`;
const PASSWORD = 'Quester123!';

describe('Labs & Submit', () => {
  let accessToken: string;
  let unlockedLabId: string | null = null;
  let lockedLabId: string | null = null;

  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: EMAIL } }).catch(() => {});

    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: EMAIL, pseudo: PSEUDO, password: PASSWORD });
    accessToken = reg.body.accessToken;

    const now = new Date();
    const unlocked = await prisma.lab.findFirst({
      where: { unlockAt: { lte: now } },
      orderBy: { dayOfYear: 'asc' },
    });
    const locked = await prisma.lab.findFirst({
      where: { unlockAt: { gt: now } },
      orderBy: { dayOfYear: 'desc' },
    });
    unlockedLabId = unlocked?.id ?? null;
    lockedLabId = locked?.id ?? null;
  });

  it('GET /api/labs — returns labs with states', async () => {
    const res = await request(app)
      .get('/api/labs')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(Array.isArray(res.body.labs)).toBe(true);
    expect(res.body.labs.length).toBeGreaterThan(0);
    const states = new Set(res.body.labs.map((l: { state: string }) => l.state));
    expect(states.has('locked') || states.has('unlocked') || states.has('completed')).toBe(true);
  });

  it('GET /api/labs?month=1 — filters by month', async () => {
    const res = await request(app).get('/api/labs?month=1').expect(200);
    expect(res.body.labs.every((l: { month: number }) => l.month === 1)).toBe(true);
  });

  it('GET /api/labs/:id — 403 when locked (non-admin)', async () => {
    if (!lockedLabId) return;
    const res = await request(app)
      .get(`/api/labs/${lockedLabId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);
    expect(res.body.error.messageKey).toBe('error.labLocked');
  });

  it('POST /api/labs/:id/submit — rejects locked lab', async () => {
    if (!lockedLabId) return;
    const res = await request(app)
      .post(`/api/labs/${lockedLabId}/submit`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ flag: 'CQ365{test}', claimedScore: 100 })
      .expect(403);
    expect(res.body.error.messageKey).toBe('error.labLocked');
  });

  it('POST /api/labs/:id/submit — accepts unlocked lab once', async () => {
    if (!unlockedLabId) {
      console.warn('No unlocked lab — skip submit test');
      return;
    }
    await prisma.submission.deleteMany({ where: { labId: unlockedLabId } });

    const res = await request(app)
      .post(`/api/labs/${unlockedLabId}/submit`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ flag: 'CQ365{test}', claimedScore: 90 })
      .expect(201);

    expect(res.body.submission.score).toBe(90);
    expect(res.body.submission.xpEarned).toBeGreaterThan(0);
  });

  it('POST /api/labs/:id/submit — rejects double submission', async () => {
    if (!unlockedLabId) return;
    const res = await request(app)
      .post(`/api/labs/${unlockedLabId}/submit`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ flag: 'CQ365{again}', claimedScore: 100 })
      .expect(409);
    expect(res.body.error.messageKey).toBe('error.alreadySubmitted');
  });
});
