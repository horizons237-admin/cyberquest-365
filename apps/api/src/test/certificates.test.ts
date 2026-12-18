import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../index.js';
import { prisma } from '../config/prisma.js';
import { generateLabs2027 } from '../utils/labs2027.js';
import { CERTIFICATE_MIN_LABS, generateCertificateCode } from '../utils/certificates.js';

const STAMP = Date.now().toString(36).slice(-6);
const PASSWORD = 'Quester123!';

async function register(prefix: string) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: `${prefix}_${STAMP}@questers.dev`, pseudo: `${prefix}${STAMP}`, password: PASSWORD });
  return { token: res.body.accessToken as string, id: res.body.user.id as string, email: `${prefix}_${STAMP}@questers.dev` };
}

/** Seed `count` submissions for the user across distinct labs. */
async function seedSubmissions(userId: string, count: number) {
  const labs = generateLabs2027().slice(0, count);
  await prisma.submission.createMany({
    data: labs.map((lab, i) => ({
      userId,
      labId: lab.id,
      score: 100 - (i % 3) * 5,
      xpEarned: lab.xp,
    })),
  });
}

describe('Certificates', () => {
  let player: Awaited<ReturnType<typeof register>>;
  let fresh: Awaited<ReturnType<typeof register>>;

  beforeAll(async () => {
    player = await register('Cert');
    fresh = await register('CertNew');
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [player.email, fresh.email] } } });
  });

  it('generateCertificateCode — 16 chars, unambiguous alphabet', () => {
    const code = generateCertificateCode();
    expect(code).toHaveLength(16);
    expect(code).toMatch(/^[A-HJ-NP-Za-km-z2-9]{16}$/);
    expect(code).not.toMatch(/[0O1lI]/);
  });

  it('POST /api/me/certificate — 400 while below the minimum', async () => {
    const res = await request(app)
      .post('/api/me/certificate')
      .set('Authorization', `Bearer ${fresh.token}`)
      .expect(400);
    expect(res.body.error.messageKey).toBe('error.certificateLocked');
    expect(res.body.error.details).toMatchObject({
      min: CERTIFICATE_MIN_LABS,
      done: 0,
      remaining: CERTIFICATE_MIN_LABS,
    });
  });

  it('POST /api/me/certificate — issues once the minimum is reached, idempotently', async () => {
    await seedSubmissions(player.id, CERTIFICATE_MIN_LABS);

    const first = await request(app)
      .post('/api/me/certificate')
      .set('Authorization', `Bearer ${player.token}`)
      .expect(200);
    expect(first.body.certificate.code).toMatch(/^[A-HJ-NP-Za-km-z2-9]{16}$/);
    expect(first.body.certificate.labsCompleted).toBe(CERTIFICATE_MIN_LABS);
    expect(first.body.certificate.verifyUrl).toContain(`/verify/${first.body.certificate.code}`);

    // Second call returns the same certificate (frozen snapshot, same code).
    const second = await request(app)
      .post('/api/me/certificate')
      .set('Authorization', `Bearer ${player.token}`)
      .expect(200);
    expect(second.body.certificate.code).toBe(first.body.certificate.code);
    expect(second.body.certificate.id).toBe(first.body.certificate.id);
  });

  it('GET /api/verify/:code — public, no auth, valid code', async () => {
    const issued = await request(app)
      .post('/api/me/certificate')
      .set('Authorization', `Bearer ${player.token}`)
      .expect(200);
    const code = issued.body.certificate.code as string;

    const res = await request(app).get(`/api/verify/${code}`).expect(200);
    expect(res.body.valid).toBe(true);
    expect(res.body.certificate.code).toBe(code);
    expect(res.body.certificate.pseudo).toBe(`Cert${STAMP}`);
  });

  it('GET /api/verify/:code — 404 for an unknown code', async () => {
    const res = await request(app).get('/api/verify/AAAAAAAAAAAAAAAA').expect(404);
    expect(res.body.error.messageKey).toBe('error.notFound');
  });

  it('GET /api/verify/:code — 400 for a malformed code', async () => {
    await request(app).get('/api/verify/short').expect(400);
    await request(app).get('/api/verify/has%20space').expect(400);
  });
});
