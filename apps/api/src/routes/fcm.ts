import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { logger } from '../config/logger.js';

export const meFcmRouter = Router();

const tokenBody = z.object({
  token: z.string().min(10).max(4096),
});

meFcmRouter.post('/', requireAuth, validate(tokenBody), async (req: AuthRequest, res) => {
  const { token } = req.body as z.infer<typeof tokenBody>;
  logger.debug({ userId: req.user!.sub, tokenPrefix: token.slice(0, 12) }, 'FCM token acknowledged');
  res.status(200).json({ ok: true });
});

meFcmRouter.delete('/', requireAuth, async (req: AuthRequest, res) => {
  logger.debug({ userId: req.user!.sub }, 'FCM token unregistered');
  res.status(200).json({ ok: true });
});
