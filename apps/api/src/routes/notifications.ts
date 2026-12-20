import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { Errors } from '../utils/errors.js';

const router = Router();

router.use(requireAuth);

/** GET /api/notifications — recent notifications + unread count */
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const me = req.user!.sub;
    const limit = Math.min(Number(req.query.limit) || 20, 50);

    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: me },
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      prisma.notification.count({ where: { userId: me, read: false } }),
    ]);

    res.json({ items, unreadCount });
  } catch (e) {
    next(e);
  }
});

/** PATCH /api/notifications/read-all — mark every notification as read */
router.patch('/read-all', async (req: AuthRequest, res, next) => {
  try {
    const me = req.user!.sub;
    await prisma.notification.updateMany({
      where: { userId: me, read: false },
      data: { read: true },
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

/** PATCH /api/notifications/:id/read — mark one notification as read */
router.patch('/:id/read', async (req: AuthRequest, res, next) => {
  try {
    const me = req.user!.sub;
    const { count } = await prisma.notification.updateMany({
      where: { id: req.params.id as string, userId: me },
      data: { read: true },
    });
    if (!count) return next(Errors.notFound('notification'));
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
