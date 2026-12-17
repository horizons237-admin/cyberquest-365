import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../index.js';
import { prisma } from '../config/prisma.js';
import { canonicalFlag, hashFlag } from '../utils/labs2027.js';

const EMAIL = `labtest_${Date.now()}@questers.dev`;
const PSEUDO = `LabT${Date.now().toString(36).slice(-6)}`;
const PASSWORD = 'Quester123!';

describe('Labs & Submit', () => {
  let accessToken: string;
  let lockedLabId: string | null = null;

  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: EMAIL } }).catch(() => {});

    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: EMAIL, pseudo: PSEUDO, password: PASSWORD });
    accessToken = reg.body.accessToken;

    const now = new Date();
    const locked = await prisma.lab.findFirst({
      where: { unlockAt: { gt: now } },
      orderBy: { dayOfYear: 'desc' },
    });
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
      .send({ flag: 'CQ365{test}' })
      .expect(403);
    expect(res.body.error.messageKey).toBe('error.labLocked');
  });
});

describe('Labs submit — scoring integrity', () => {
  const FLAG_SECRET = process.env.FLAG_SECRET!;
  const PLAYABLE = 'T901';
  const NO_FLAG = 'T902';
  const email = `submit_${Date.now()}@questers.dev`;
  let token: string;

  const submit = (labId: string, body: object) =>
    request(app).post(`/api/labs/${labId}/submit`).set('Authorization', `Bearer ${token}`).send(body);

  beforeAll(async () => {
    await prisma.lab.deleteMany({ where: { id: { in: [PLAYABLE, NO_FLAG] } } });
    const base = {
      month: 1,
      dayOfMonth: 1,
      category: 'WEB' as const,
      difficulty: 1,
      xp: 150,
      maxScore: 100,
      unlockAt: new Date('2020-01-01T00:00:00Z'),
    };
    await prisma.lab.createMany({
      data: [
        {
          ...base,
          id: PLAYABLE,
          dayOfYear: 9901,
          title: 'Fixture playable',
          flagHash: hashFlag(canonicalFlag(PLAYABLE, FLAG_SECRET)),
        },
        { ...base, id: NO_FLAG, dayOfYear: 9902, title: 'Fixture without flag', flagHash: null },
      ],
    });
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email, pseudo: `Sub${Date.now().toString(36).slice(-6)}`, password: PASSWORD });
    token = reg.body.accessToken;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.lab.deleteMany({ where: { id: { in: [PLAYABLE, NO_FLAG] } } });
  });

  it('rejects the flag guessed from the lab id', async () => {
    const res = await submit(PLAYABLE, { flag: `CQ365{${PLAYABLE.toLowerCase()}}` }).expect(400);
    expect(res.body.error.code).toBe('INVALID_FLAG');
  });

  it('rejects a submission without flag', async () => {
    const res = await submit(PLAYABLE, { claimedScore: 100 }).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects labs that have no flag configured', async () => {
    const res = await submit(NO_FLAG, { flag: 'CQ365{anything}' }).expect(409);
    expect(res.body.error.code).toBe('LAB_NOT_PLAYABLE');
  });

  it('ignores a client-claimed score and awards server-side score', async () => {
    const res = await submit(PLAYABLE, {
      flag: canonicalFlag(PLAYABLE, FLAG_SECRET),
      claimedScore: 1,
    }).expect(201);
    expect(res.body.submission.score).toBe(100);
    expect(res.body.submission.xpEarned).toBe(150);
  });

  it('rejects double submission', async () => {
    const res = await submit(PLAYABLE, { flag: canonicalFlag(PLAYABLE, FLAG_SECRET) }).expect(409);
    expect(res.body.error.messageKey).toBe('error.alreadySubmitted');
  });
});
