import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { env } from '../config/env.js';
import { isPushConfigured } from '../utils/push.js';
import { Errors } from '../utils/errors.js';

const router = Router();

const subscribeBody = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(10).max(512),
    auth: z.string().min(8).max(256),
  }),
});

/** Public VAPID key for the browser PushManager.subscribe call. */
router.get('/vapid-public-key', (_req, res) => {
  if (!isPushConfigured()) {
    return res.json({ enabled: false, publicKey: null });
  }
  res.json({ enabled: true, publicKey: env.VAPID_PUBLIC_KEY });
});

/** Register / refresh a browser subscription for the current user. */
router.post('/subscribe', requireAuth, validate(subscribeBody), async (req: AuthRequest, res, next) => {
  try {
    if (!isPushConfigured()) return next(Errors.badRequest('error.pushDisabled'));
    const { endpoint, keys } = req.body as z.infer<typeof subscribeBody>;
    const userId = req.user!.sub;
    const ua = String(req.headers['user-agent'] ?? '').slice(0, 300) || null;

    const now = new Date();
    const sub = await prisma.pushSubscription.upsert({
      where: { endpoint },
      create: {
        userId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        userAgent: ua,
        updatedAt: now,
      },
      update: {
        userId,
        p256dh: keys.p256dh,
        auth: keys.auth,
        userAgent: ua,
        updatedAt: now,
      },
    });

    res.status(201).json({ ok: true, id: sub.id });
  } catch (e) {
    next(e);
  }
});

/** Remove a subscription (logout / disable notifications). */
router.delete('/subscribe', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const endpoint = String((req.body as { endpoint?: string })?.endpoint ?? req.query.endpoint ?? '');
    if (!endpoint) return next(Errors.badRequest('error.validation'));
    await prisma.pushSubscription.deleteMany({
      where: { userId: req.user!.sub, endpoint },
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

/** Whether the current user has at least one active subscription. */
router.get('/status', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const count = await prisma.pushSubscription.count({ where: { userId: req.user!.sub } });
    res.json({ enabled: isPushConfigured(), subscribed: count > 0, count });
  } catch (e) {
    next(e);
  }
});

export default router;
