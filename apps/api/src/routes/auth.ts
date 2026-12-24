import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { validate } from '../middleware/validate.js';
import {
  hashPassword,
  verifyPassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/auth.js';
import { Errors, isUniqueViolation } from '../utils/errors.js';
import { env } from '../config/env.js';
import {
  googleAuthUrl,
  googleEnabled,
  googleProfileFromCode,
  parseGoogleState,
  type GoogleProfile,
} from '../utils/google.js';
import type { AuthRequest } from '../middleware/auth.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email().max(255),
  pseudo: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Pseudo: letters, numbers, _ and - only'),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function setRefreshCookie(res: import('express').Response, token: string) {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res: import('express').Response) {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/api/auth',
  });
}

router.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    const { email, pseudo, password } = req.body as z.infer<typeof registerSchema>;

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { pseudo: { equals: pseudo, mode: 'insensitive' } }] },
    });
    if (existing) {
      return next(Errors.conflict('error.emailOrPseudoTaken'));
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        pseudo,
        passwordHash,
        avatarUrl: `https://api.dicebear.com/9.x/identicon/svg?seed=${pseudo}`,
      },
    });

    const accessToken = signAccessToken({
      sub: user.id,
      pseudo: user.pseudo,
      role: user.role,
    });
    const refreshToken = signRefreshToken(user.id);
    setRefreshCookie(res, refreshToken);

    res.status(201).json({
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        pseudo: user.pseudo,
        avatarUrl: user.avatarUrl,
        role: user.role,
      },
    });
  } catch (e) {
    if (isUniqueViolation(e)) return next(Errors.conflict('error.emailOrPseudoTaken'));
    next(e);
  }
});

router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;

    const user = await prisma.user.findUnique({ where: { email } });
    if (user?.disabledAt) return next(Errors.accountDisabled());
    // passwordHash is null for Google accounts — they must use "Sign in with Google".
    if (!user || !user.passwordHash || !(await verifyPassword(user.passwordHash, password))) {
      return next(Errors.unauthorized());
    }

    const accessToken = signAccessToken({
      sub: user.id,
      pseudo: user.pseudo,
      role: user.role,
    });
    const refreshToken = signRefreshToken(user.id);
    setRefreshCookie(res, refreshToken);

    res.json({
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        pseudo: user.pseudo,
        avatarUrl: user.avatarUrl,
        role: user.role,
      },
    });
  } catch (e) {
    next(e);
  }
});

/**
 * Google OAuth (authorization code flow).
 * GET /api/auth/google?client=mobile → deep link cyberquest://auth?token=… after callback.
 * GET /api/auth/google/callback?code&state → 302 web or mobile.
 */
/** Public flag so the web can show/hide the "Sign in with Google" button. */
router.get('/google/enabled', (_req, res) => {
  res.json({ enabled: googleEnabled() });
});

router.get('/google', (req, res, next) => {
  if (!googleEnabled()) return next(Errors.notFound('google'));
  const client = req.query.client === 'mobile' ? 'mobile' : 'web';
  res.redirect(googleAuthUrl(client));
});

router.get('/google/callback', async (req, res, next) => {
  try {
    const { code, state, error } = req.query as Record<string, string | undefined>;
    if (error) return next(Errors.badRequest('error.googleCancelled'));
    if (!code || !state) {
      return next(Errors.badRequest('error.googleInvalidState'));
    }
    const oauthState = parseGoogleState(state);
    if (!oauthState) {
      return next(Errors.badRequest('error.googleInvalidState'));
    }
    if (!googleEnabled()) return next(Errors.notFound('google'));

    const profile = await googleProfileFromCode(code);
    const user = await findOrCreateGoogleUser(profile);
    if (user.disabledAt) return next(Errors.accountDisabled());

    const accessToken = signAccessToken({
      sub: user.id,
      pseudo: user.pseudo,
      role: user.role,
    });
    const tokenQ = encodeURIComponent(accessToken);
    if (oauthState.client === 'mobile') {
      res.redirect(`cyberquest://auth?token=${tokenQ}`);
    } else {
      res.redirect(`${env.PUBLIC_URL.replace(/\/$/, '')}/auth/google?token=${tokenQ}`);
    }
  } catch (e) {
    next(e);
  }
});

/** Find the user by (verified) email, or create one from the Google profile. */
async function findOrCreateGoogleUser(profile: GoogleProfile) {
  const email = profile.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;

  const basePseudo =
    (profile.name || email.split('@')[0] || 'quester')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 20) || 'quester';
  let pseudo = basePseudo;
  for (let i = 2; ; i++) {
    const taken = await prisma.user.findFirst({
      where: { pseudo: { equals: pseudo, mode: 'insensitive' } },
    });
    if (!taken) break;
    pseudo = `${basePseudo.slice(0, 16)}${i}`;
  }

  return prisma.user.create({
    data: {
      email,
      pseudo,
      passwordHash: null,
      avatarUrl: profile.picture || `https://api.dicebear.com/9.x/identicon/svg?seed=${pseudo}`,
    },
  });
}

router.post('/refresh', async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken as string | undefined;
    if (!token) return next(Errors.unauthorized());

    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      clearRefreshCookie(res);
      return next(Errors.unauthorized());
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.disabledAt) {
      clearRefreshCookie(res);
      return next(Errors.unauthorized());
    }

    const accessToken = signAccessToken({
      sub: user.id,
      pseudo: user.pseudo,
      role: user.role,
    });
    const newRefresh = signRefreshToken(user.id);
    setRefreshCookie(res, newRefresh);

    res.json({ accessToken });
  } catch (e) {
    next(e);
  }
});

router.post('/logout', (_req, res) => {
  clearRefreshCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: {
        id: true,
        email: true,
        pseudo: true,
        avatarUrl: true,
        certificateName: true,
        emailReminders: true,
        role: true,
      },
    });
    if (!user) return next(Errors.notFound('user'));
    res.json({ user });
  } catch (e) {
    next(e);
  }
});

export default router;
