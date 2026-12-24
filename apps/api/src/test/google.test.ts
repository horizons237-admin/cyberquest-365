import { describe, it, expect, beforeAll, afterAll, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../index.js';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';

const STAMP = Date.now().toString(36).slice(-6);
const GOOGLE_EMAIL = `google_${STAMP}@questers.dev`;
const GOOGLE_NAME = 'Ada Lovelace';
const GOOGLE_PICTURE = 'https://lh3.googleusercontent.com/a/ada';

/** Mock the two Google HTTP calls (token exchange + userinfo). */
function mockGoogleFetch() {
  return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    if (u.includes('/token')) {
      return new Response(JSON.stringify({ access_token: 'mock-access-token' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (u.includes('/userinfo')) {
      return new Response(
        JSON.stringify({
          email: GOOGLE_EMAIL,
          email_verified: true,
          name: GOOGLE_NAME,
          picture: GOOGLE_PICTURE,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response('not found', { status: 404 });
  });
}

function validState(): string {
  return jwt.sign({ type: 'google-oauth' }, env.JWT_ACCESS_SECRET, { expiresIn: '5m' });
}

function validMobileState(): string {
  return jwt.sign({ type: 'google-oauth', client: 'mobile' }, env.JWT_ACCESS_SECRET, { expiresIn: '5m' });
}

describe('Google OAuth', () => {
  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: GOOGLE_EMAIL } }).catch(() => {});
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: GOOGLE_EMAIL } }).catch(() => {});
  });

  beforeEach(() => {
    vi.stubGlobal('fetch', mockGoogleFetch());
  });

  it('GET /api/auth/google/enabled — reports configuration state', async () => {
    const res = await request(app).get('/api/auth/google/enabled').expect(200);
    // In the test env GOOGLE_CLIENT_ID is empty → disabled.
    expect(res.body.enabled).toBe(false);
  });

  it('GET /api/auth/google — 404 when Google is not configured', async () => {
    const res = await request(app).get('/api/auth/google').expect(404);
    expect(res.body.error.messageKey).toBe('error.notFound');
  });

  it('GET /api/auth/google/callback — 400 on a bad state (CSRF)', async () => {
    const res = await request(app)
      .get('/api/auth/google/callback?code=abc&state=not-a-valid-state')
      .expect(400);
    expect(res.body.error.messageKey).toBe('error.googleInvalidState');
  });

  it('GET /api/auth/google/callback — 400 when the user cancels', async () => {
    const res = await request(app)
      .get(`/api/auth/google/callback?error=access_denied&state=${validState()}`)
      .expect(400);
    expect(res.body.error.messageKey).toBe('error.googleCancelled');
  });

  it('GET /api/auth/google/callback — find-or-create + redirect with token (when configured)', async () => {
    // env is parsed once at import; patch the exported object to simulate a configured deployment.
    const e = env as unknown as { GOOGLE_CLIENT_ID: string; GOOGLE_CLIENT_SECRET: string };
    e.GOOGLE_CLIENT_ID = 'test-client-id';
    e.GOOGLE_CLIENT_SECRET = 'test-client-secret';

    try {
      const res = await request(app)
        .get(`/api/auth/google/callback?code=mock-code&state=${validState()}`)
        .expect(302);

      const location = res.headers.location as string;
      expect(location).toContain('/auth/google?token=');
      const token = decodeURIComponent(location.split('token=')[1]);
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string; pseudo: string };

      // User was created from the Google profile.
      const user = await prisma.user.findUnique({ where: { email: GOOGLE_EMAIL } });
      expect(user).not.toBeNull();
      expect(user!.passwordHash).toBeNull();
      expect(user!.avatarUrl).toBe(GOOGLE_PICTURE);
      expect(payload.sub).toBe(user!.id);
      expect(payload.pseudo).toMatch(/^ada/i);

      // Second callback reuses the same account (no duplicate).
      const res2 = await request(app)
        .get(`/api/auth/google/callback?code=mock-code&state=${validState()}`)
        .expect(302);
      const token2 = decodeURIComponent((res2.headers.location as string).split('token=')[1]);
      const payload2 = jwt.verify(token2, env.JWT_ACCESS_SECRET) as { sub: string };
      expect(payload2.sub).toBe(user!.id);
    } finally {
      e.GOOGLE_CLIENT_ID = '';
      e.GOOGLE_CLIENT_SECRET = '';
    }
  });

  it('GET /api/auth/google/callback — mobile client redirects to cyberquest://auth', async () => {
    const e = env as unknown as { GOOGLE_CLIENT_ID: string; GOOGLE_CLIENT_SECRET: string };
    e.GOOGLE_CLIENT_ID = 'test-client-id';
    e.GOOGLE_CLIENT_SECRET = 'test-client-secret';

    try {
      const res = await request(app)
        .get(`/api/auth/google/callback?code=mock-code&state=${validMobileState()}`)
        .expect(302);

      const location = res.headers.location as string;
      expect(location.startsWith('cyberquest://auth?token=')).toBe(true);
      const token = decodeURIComponent(location.split('token=')[1]);
      jwt.verify(token, env.JWT_ACCESS_SECRET);
    } finally {
      e.GOOGLE_CLIENT_ID = '';
      e.GOOGLE_CLIENT_SECRET = '';
    }
  });
});
