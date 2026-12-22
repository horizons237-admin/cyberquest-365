import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../index.js';
import { prisma } from '../config/prisma.js';

/**
 * Admin panel API tests.
 *
 * The seed creates a pre-existing ADMIN (Alice), so beforeAll snapshots every
 * current admin, demotes them all to USER, and makes the test admin the ONLY
 * active admin. afterAll restores the snapshot so the seeded DB is unchanged.
 */

const SUFFIX = Date.now().toString(36);
const ADMIN_EMAIL = `admin_${SUFFIX}@questers.dev`;
const ADMIN_PSEUDO = `Admin${SUFFIX}`;
const USER_EMAIL = `user_${SUFFIX}@questers.dev`;
const USER_PSEUDO = `User${SUFFIX}`;
const SECOND_ADMIN_EMAIL = `admin2_${SUFFIX}@questers.dev`;
const SECOND_ADMIN_PSEUDO = `Admin2${SUFFIX}`;
const PASSWORD = 'Quester123!';

type PriorAdmin = { id: string; role: 'USER' | 'ADMIN'; disabledAt: Date | null };

describe('Admin panel API', () => {
  let priorAdmins: PriorAdmin[] = [];
  let adminId = '';
  let userId = '';
  let secondAdminId = '';
  let adminToken = '';
  let userToken = '';
  let userRefreshCookies: string[] = [];

  async function register(email: string, pseudo: string) {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email, pseudo, password: PASSWORD })
      .expect(201);
    return res.body as { user: { id: string }; accessToken: string };
  }

  async function login(email: string, password = PASSWORD) {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password })
      .expect(200);
    return res.body as { accessToken: string };
  }

  beforeAll(async () => {
    // Snapshot + demote every existing admin so the test admin is the only one.
    priorAdmins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true, role: true, disabledAt: true },
    });
    await prisma.user.updateMany({ where: { role: 'ADMIN' }, data: { role: 'USER' } });

    // Clean slate for this run's users.
    await prisma.user.deleteMany({
      where: { email: { in: [ADMIN_EMAIL, USER_EMAIL, SECOND_ADMIN_EMAIL] } },
    });

    const admin = await register(ADMIN_EMAIL, ADMIN_PSEUDO);
    adminId = admin.user.id;
    const user = await register(USER_EMAIL, USER_PSEUDO);
    userId = user.user.id;
    const second = await register(SECOND_ADMIN_EMAIL, SECOND_ADMIN_PSEUDO);
    secondAdminId = second.user.id;

    // Promote directly in the DB, then log in so the JWT carries role ADMIN.
    await prisma.user.update({ where: { id: adminId }, data: { role: 'ADMIN' } });
    await prisma.user.update({ where: { id: secondAdminId }, data: { role: 'ADMIN' } });

    adminToken = (await login(ADMIN_EMAIL)).accessToken;
    userToken = (await login(USER_EMAIL)).accessToken;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: USER_EMAIL, password: PASSWORD })
      .expect(200);
    userRefreshCookies = userLogin.headers['set-cookie'] as string[];
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [ADMIN_EMAIL, USER_EMAIL, SECOND_ADMIN_EMAIL] } },
    });
    for (const a of priorAdmins) {
      await prisma.user
        .update({ where: { id: a.id }, data: { role: a.role, disabledAt: a.disabledAt } })
        .catch(() => {});
    }
  });

  // ------------------------------------------------------------------
  // Access control
  // ------------------------------------------------------------------

  it('GET /api/admin/dashboard — 401 without token', async () => {
    const res = await request(app).get('/api/admin/dashboard').expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('GET /api/admin/dashboard — 403 for non-admin', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('GET /api/admin/dashboard — 200 for admin with stats', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.totalUsers).toBeGreaterThan(0);
    expect(res.body.newUsers7d).toBeGreaterThanOrEqual(0);
    expect(res.body.submissionsToday).toBeGreaterThanOrEqual(0);
    expect(res.body.labsPerMonth).toHaveLength(12);
    expect(Array.isArray(res.body.topPlayers)).toBe(true);
  });

  // ------------------------------------------------------------------
  // Users
  // ------------------------------------------------------------------

  it('GET /api/admin/users — paginated, never exposes passwordHash', async () => {
    const res = await request(app)
      .get('/api/admin/users?pageSize=50')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.users.length).toBeGreaterThan(0);
    expect(res.body.total).toBeGreaterThan(0);
    for (const u of res.body.users) {
      expect(u.passwordHash).toBeUndefined();
      expect(['password', 'google']).toContain(u.loginType);
    }
  });

  it('GET /api/admin/users?role=ADMIN — only admins returned', async () => {
    const res = await request(app)
      .get('/api/admin/users?role=ADMIN&pageSize=100')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.users.length).toBeGreaterThanOrEqual(2);
    for (const u of res.body.users) expect(u.role).toBe('ADMIN');
  });

  it('GET /api/admin/users/:id — profile, stats and login type', async () => {
    const res = await request(app)
      .get(`/api/admin/users/${userId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.user.id).toBe(userId);
    expect(res.body.user.loginType).toBe('password');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.stats).toHaveProperty('totalXp');
    expect(res.body.stats).toHaveProperty('friendsCount');
    expect(Array.isArray(res.body.recentSubmissions)).toBe(true);
  });

  it('PATCH /users/:id/role — promotes a user to ADMIN', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${userId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'ADMIN' })
      .expect(200);
    expect(res.body.user.role).toBe('ADMIN');
  });

  it('PATCH /users/:id/role — self-demotion is rejected', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${adminId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'USER' })
      .expect(403);
    expect(res.body.error.code).toBe('SELF_DEMOTION');
  });

  it('PATCH /users/:id/role — demotes a second admin (not the last one)', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${secondAdminId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'USER' })
      .expect(200);
    expect(res.body.user.role).toBe('USER');
  });

  it('PATCH /users/:id/disabled — disables an account', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${userId}/disabled`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ disabled: true })
      .expect(200);
    expect(res.body.user.disabledAt).not.toBeNull();
  });

  it('POST /api/auth/login — disabled account is rejected', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: USER_EMAIL, password: PASSWORD })
      .expect(403);
    expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
  });

  it('POST /api/auth/refresh — disabled account gets 401 and cleared cookie', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', userRefreshCookies)
      .expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('PATCH /users/:id/disabled — last active admin cannot disable themselves', async () => {
    // secondAdmin was demoted above and the test user is disabled,
    // so the test admin is the only active admin.
    const res = await request(app)
      .patch(`/api/admin/users/${adminId}/disabled`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ disabled: true })
      .expect(403);
    expect(res.body.error.code).toBe('LAST_ADMIN');
  });

  it('PATCH /users/:id/disabled — re-enables an account', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${userId}/disabled`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ disabled: false })
      .expect(200);
    expect(res.body.user.disabledAt).toBeNull();
  });

  it('POST /users/:id/reset-progress — wrong pseudo is rejected', async () => {
    const res = await request(app)
      .post(`/api/admin/users/${userId}/reset-progress`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ confirmPseudo: 'not-the-pseudo' })
      .expect(400);
    expect(res.body.error.code).toBe('CONFIRM_MISMATCH');
  });

  it('POST /users/:id/reset-progress — wipes submissions and scores', async () => {
    const res = await request(app)
      .post(`/api/admin/users/${userId}/reset-progress`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ confirmPseudo: USER_PSEUDO })
      .expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.submissionsDeleted).toBeGreaterThanOrEqual(0);
  });

  it('PATCH /users/:id/role — demotes the test user back to USER', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${userId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'USER' })
      .expect(200);
    expect(res.body.user.role).toBe('USER');
  });

  it('DELETE /users/:id — last active admin cannot delete themselves', async () => {
    const res = await request(app)
      .delete(`/api/admin/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ confirmPseudo: ADMIN_PSEUDO })
      .expect(403);
    expect(res.body.error.code).toBe('LAST_ADMIN');
  });

  it('DELETE /users/:id — deletes a user with typed confirmation', async () => {
    await request(app)
      .delete(`/api/admin/users/${userId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ confirmPseudo: USER_PSEUDO })
      .expect(204);
    const gone = await prisma.user.findUnique({ where: { id: userId } });
    expect(gone).toBeNull();
  });

  // ------------------------------------------------------------------
  // Labs
  // ------------------------------------------------------------------

  it('GET /api/admin/labs — filters work and flags are never included', async () => {
    const res = await request(app)
      .get('/api/admin/labs?month=1&pageSize=10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.labs.length).toBeGreaterThan(0);
    for (const lab of res.body.labs) {
      expect(lab.month).toBe(1);
      expect(lab.flag).toBeUndefined();
      expect(lab.flagHash).toBeUndefined();
      expect(typeof lab.solves).toBe('number');
      expect(typeof lab.hasFlag).toBe('boolean');
    }
  });

  it('GET /api/admin/labs/:id/flag — reveals the derived flag', async () => {
    const listRes = await request(app)
      .get('/api/admin/labs?month=1&pageSize=1')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const labId = listRes.body.labs[0]?.id as string;
    expect(labId).toBeTruthy();

    const res = await request(app)
      .get(`/api/admin/labs/${encodeURIComponent(labId)}/flag`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.labId).toBe(labId);
    expect(res.body.flag).toMatch(/^CQ365\{[0-9a-f]{32}\}$/);
  });

  // ------------------------------------------------------------------
  // Audit log
  // ------------------------------------------------------------------

  it('GET /api/admin/audit — newest first, with adminPseudo', async () => {
    const res = await request(app)
      .get('/api/admin/audit?pageSize=20')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.entries.length).toBeGreaterThan(0);
    for (let i = 1; i < res.body.entries.length; i++) {
      expect(new Date(res.body.entries[i - 1].createdAt).getTime()).toBeGreaterThanOrEqual(
        new Date(res.body.entries[i].createdAt).getTime()
      );
    }
    expect(res.body.entries[0].adminPseudo).toBe(ADMIN_PSEUDO);
  });

  it('GET /api/admin/audit?action= — filters by action', async () => {
    const res = await request(app)
      .get('/api/admin/audit?action=lab.flag_view&pageSize=50')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.entries.length).toBeGreaterThan(0);
    for (const e of res.body.entries) expect(e.action).toBe('lab.flag_view');
  });

  it('audit records role_change, disable, enable and delete actions', async () => {
    for (const action of ['user.role_change', 'user.disable', 'user.enable', 'user.delete']) {
      const res = await request(app)
        .get(`/api/admin/audit?action=${action}&pageSize=5`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(res.body.total, `expected audit entries for ${action}`).toBeGreaterThanOrEqual(1);
    }
  });
});
