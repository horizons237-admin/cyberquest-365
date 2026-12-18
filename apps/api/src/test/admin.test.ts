import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../index.js';
import { prisma } from '../config/prisma.js';

const suffix = Date.now().toString(36);
const adminPseudo = `admin_${suffix}`;
const adminEmail = `admin_${suffix}@test.dev`;
const userPseudo = `user_${suffix}`;
const userEmail = `user_${suffix}@test.dev`;
const password = 'TestPass123!';

let adminToken: string;
let userToken: string;
let userRefreshCookie: string;
let adminId: string;
let userId: string;
let priorAdmins: { id: string; role: string; disabledAt: Date | null }[];

async function register(pseudo: string, email: string): Promise<{ token: string; refreshCookie: string }> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ pseudo, email, password });
  expect(res.status).toBe(201);
  const setCookie = (res.headers['set-cookie'] as string[]).find((c) => c.startsWith('refreshToken='));
  return { token: res.body.accessToken, refreshCookie: setCookie?.split(';')[0] ?? '' };
}

beforeAll(async () => {
  // Snapshot existing admins (seed creates one) and demote them so the
  // test admin is the only active admin — required for last-admin tests.
  priorAdmins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true, role: true, disabledAt: true },
  });
  await prisma.user.updateMany({
    where: { id: { in: priorAdmins.map((a) => a.id) } },
    data: { role: 'USER' },
  });

  adminToken = (await register(adminPseudo, adminEmail)).token;
  const userReg = await register(userPseudo, userEmail);
  userToken = userReg.token;
  userRefreshCookie = userReg.refreshCookie;
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: adminEmail } });
  const user = await prisma.user.findUniqueOrThrow({ where: { email: userEmail } });
  adminId = admin.id;
  userId = user.id;
  await prisma.user.update({ where: { id: adminId }, data: { role: 'ADMIN' } });
  // Re-login so the JWT carries the ADMIN role.
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: adminEmail, password });
  expect(login.status).toBe(200);
  adminToken = login.body.accessToken;
});

afterAll(async () => {
  const ids = [adminId, userId].filter(Boolean);
  if (ids.length) await prisma.user.deleteMany({ where: { id: { in: ids } } });
  for (const a of priorAdmins) {
    await prisma.user.update({ where: { id: a.id }, data: { role: a.role as 'USER' | 'ADMIN', disabledAt: a.disabledAt } });
  }
});

describe('admin access control', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/admin/dashboard');
    expect(res.status).toBe(401);
  });

  it('rejects regular users with 403', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it('allows admins', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('totalUsers');
    expect(res.body).toHaveProperty('topPlayers');
  });
});

describe('admin users', () => {
  it('lists users without passwordHash and with loginType', async () => {
    const res = await request(app)
      .get('/api/admin/users?search=' + adminPseudo)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBeGreaterThanOrEqual(1);
    const entry = res.body.users.find((u: { pseudo: string }) => u.pseudo === adminPseudo);
    expect(entry).toBeDefined();
    expect(entry.passwordHash).toBeUndefined();
    expect(entry.loginType).toBe('password');
  });

  it('filters by role', async () => {
    const res = await request(app)
      .get('/api/admin/users?role=ADMIN')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    for (const u of res.body.users) {
      expect(u.role).toBe('ADMIN');
    }
  });

  it('returns user detail with stats', async () => {
    const res = await request(app)
      .get(`/api/admin/users/${userId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.pseudo).toBe(userPseudo);
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.stats).toHaveProperty('totalXp');
    expect(res.body.stats).toHaveProperty('labsCompleted');
    expect(res.body.stats).toHaveProperty('friendsCount');
  });

  it('promotes a user to ADMIN', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${userId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'ADMIN' });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
  });

  it('rejects self-demotion', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${adminId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'USER' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SELF_DEMOTION');
  });

  it('demotes a second admin (not the last one)', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${userId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'USER' });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('USER');
  });

  it('disables a user', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${userId}/disabled`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ disabled: true });
    expect(res.status).toBe(200);
    expect(res.body.user.disabledAt).toBeTruthy();
  });

  it('blocks login for a disabled account', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: userEmail, password });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
  });

  it('blocks refresh for a disabled account', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [userRefreshCookie]);
    expect(res.status).toBe(401);
  });

  it('rejects disabling the last active admin', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${adminId}/disabled`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ disabled: true });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('LAST_ADMIN');
  });

  it('re-enables a user', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${userId}/disabled`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ disabled: false });
    expect(res.status).toBe(200);
    expect(res.body.user.disabledAt).toBeNull();
  });

  it('rejects reset-progress with wrong confirmation', async () => {
    const res = await request(app)
      .post(`/api/admin/users/${userId}/reset-progress`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ confirmPseudo: 'wrong' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CONFIRM_MISMATCH');
  });

  it('rejects deleting the last active admin', async () => {
    const res = await request(app)
      .delete(`/api/admin/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ confirmPseudo: adminPseudo });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('LAST_ADMIN');
  });

  it('deletes a user with typed confirmation', async () => {
    const res = await request(app)
      .delete(`/api/admin/users/${userId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ confirmPseudo: userPseudo });
    expect(res.status).toBe(204);
  });
});

describe('admin labs', () => {
  it('lists labs without flags', async () => {
    const res = await request(app)
      .get('/api/admin/labs?month=1')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.labs.length).toBeGreaterThan(0);
    for (const lab of res.body.labs) {
      expect(lab.flag).toBeUndefined();
      expect(lab.flagHash).toBeUndefined();
      expect(lab).toHaveProperty('solves');
    }
  });

  it('reveals a flag only on explicit request and audits it', async () => {
    const list = await request(app)
      .get('/api/admin/labs?month=1')
      .set('Authorization', `Bearer ${adminToken}`);
    const lab = list.body.labs[0];
    const before = await request(app)
      .get('/api/admin/audit?action=lab.flag_view')
      .set('Authorization', `Bearer ${adminToken}`);
    const res = await request(app)
      .get(`/api/admin/labs/${lab.id}/flag`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.flag).toMatch(/^CQ365\{[0-9a-f]{32}\}$/);
    const after = await request(app)
      .get('/api/admin/audit?action=lab.flag_view')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(after.body.total).toBe(before.body.total + 1);
  });
});

describe('admin audit', () => {
  it('returns entries newest first with admin pseudo', async () => {
    const res = await request(app)
      .get('/api/admin/audit?limit=5')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.entries.length).toBeGreaterThan(0);
    expect(res.body.entries[0]).toHaveProperty('adminPseudo');
    const dates = res.body.entries.map((e: { createdAt: string }) => new Date(e.createdAt).getTime());
    for (let i = 1; i < dates.length; i++) {
      expect(dates[i - 1]).toBeGreaterThanOrEqual(dates[i]);
    }
  });

  it('filters by action', async () => {
    const res = await request(app)
      .get('/api/admin/audit?action=user.role_change')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    for (const e of res.body.entries) {
      expect(e.action).toBe('user.role_change');
    }
  });

  it('records role change, disable, enable and delete actions', async () => {
    const res = await request(app)
      .get('/api/admin/audit?limit=100')
      .set('Authorization', `Bearer ${adminToken}`);
    const actions = new Set(res.body.entries.map((e: { action: string }) => e.action));
    expect(actions.has('user.role_change')).toBe(true);
    expect(actions.has('user.disable')).toBe(true);
    expect(actions.has('user.enable')).toBe(true);
    expect(actions.has('user.delete')).toBe(true);
  });
});
