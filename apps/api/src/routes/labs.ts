import { createHash } from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, optionalAuth, type AuthRequest } from '../middleware/auth.js';
import { Errors } from '../utils/errors.js';

const router = Router();

const monthQuery = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
});

const submitBody = z.object({
  flag: z.string().min(1).max(512).optional(),
  claimedScore: z.number().int().min(0).max(100).optional(),
});

type LabState = 'locked' | 'unlocked' | 'completed';

// GET /api/labs?month=1
router.get('/', optionalAuth, validate(monthQuery, 'query'), async (req: AuthRequest, res, next) => {
  try {
    const { month } = req.query as z.infer<typeof monthQuery>;
    const now = new Date();
    const isAdmin = req.user?.role === 'ADMIN';

    const labs = await prisma.lab.findMany({
      where: month ? { month } : undefined,
      orderBy: { dayOfYear: 'asc' },
      include: req.user
        ? {
            submissions: {
              where: { userId: req.user.sub },
              select: { score: true, xpEarned: true, submittedAt: true },
            },
          }
        : undefined,
    });

    const result = labs.map((lab) => {
      const sub = (lab as typeof lab & { submissions?: { score: number; xpEarned: number; submittedAt: Date }[] })
        .submissions?.[0];
      let state: LabState = 'locked';
      if (isAdmin || lab.unlockAt <= now) {
        state = sub ? 'completed' : 'unlocked';
      }
      return {
        id: lab.id,
        dayOfYear: lab.dayOfYear,
        month: lab.month,
        dayOfMonth: lab.dayOfMonth,
        title: lab.title,
        category: lab.category,
        difficulty: lab.difficulty,
        xp: lab.xp,
        unlockAt: lab.unlockAt,
        maxScore: lab.maxScore,
        state,
        score: sub?.score ?? null,
        xpEarned: sub?.xpEarned ?? null,
        submittedAt: sub?.submittedAt ?? null,
      };
    });

    res.json({ labs: result });
  } catch (e) {
    next(e);
  }
});

// GET /api/labs/:id
router.get('/:id', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const now = new Date();
    const isAdmin = req.user?.role === 'ADMIN';

    const lab = await prisma.lab.findUnique({
      where: { id },
      include: req.user
        ? {
            submissions: {
              where: { userId: req.user.sub },
              select: { score: true, xpEarned: true, submittedAt: true },
            },
          }
        : undefined,
    });

    if (!lab) return next(Errors.notFound('lab'));

    if (!isAdmin && lab.unlockAt > now) {
      return next(Errors.labLocked());
    }

    const sub = (lab as typeof lab & { submissions?: { score: number; xpEarned: number; submittedAt: Date }[] })
      .submissions?.[0];

    res.json({
      lab: {
        id: lab.id,
        dayOfYear: lab.dayOfYear,
        month: lab.month,
        dayOfMonth: lab.dayOfMonth,
        title: lab.title,
        description: lab.description,
        theory: lab.theory,
        category: lab.category,
        difficulty: lab.difficulty,
        xp: lab.xp,
        unlockAt: lab.unlockAt,
        maxScore: lab.maxScore,
        state: sub ? 'completed' : 'unlocked',
        score: sub?.score ?? null,
        xpEarned: sub?.xpEarned ?? null,
        submittedAt: sub?.submittedAt ?? null,
      },
    });
  } catch (e) {
    next(e);
  }
});

// POST /api/labs/:id/submit
router.post(
  '/:id/submit',
  requireAuth,
  validate(submitBody),
  async (req: AuthRequest, res, next) => {
    try {
      const labId = req.params.id as string;
      const userId = req.user!.sub;
      const now = new Date();
      const isAdmin = req.user!.role === 'ADMIN';

      const lab = await prisma.lab.findUnique({ where: { id: labId } });
      if (!lab) return next(Errors.notFound('lab'));

      if (!isAdmin && lab.unlockAt > now) {
        return next(Errors.labLocked());
      }

      const existing = await prisma.submission.findUnique({
        where: { userId_labId: { userId, labId } },
      });
      if (existing) return next(Errors.alreadySubmitted());

      const body = req.body as z.infer<typeof submitBody>;

      // Flag verification (server-side). flagHash = sha256(canonical flag)
      if (lab.flagHash) {
        if (!body.flag) {
          return next(Errors.invalidFlag());
        }
        const submitted = createHash('sha256').update(body.flag.trim()).digest('hex');
        if (submitted !== lab.flagHash) {
          return next(Errors.invalidFlag());
        }
      }

      let score = lab.maxScore;
      if (typeof body.claimedScore === 'number') {
        score = Math.max(0, Math.min(lab.maxScore, body.claimedScore));
      }
      if (!lab.flagHash && !isAdmin && !body.flag) {
        score = Math.min(score, 50);
      }
      if (lab.flagHash && body.flag) {
        score =
          typeof body.claimedScore === 'number'
            ? Math.max(0, Math.min(lab.maxScore, body.claimedScore))
            : lab.maxScore;
      }

      const xpEarned = Math.round((lab.xp * score) / lab.maxScore);

      const submission = await prisma.submission.create({
        data: { userId, labId, score, xpEarned },
      });

      const year = lab.unlockAt.getUTCFullYear();
      const month = lab.month;

      await prisma.monthlyScore.upsert({
        where: { userId_year_month: { userId, year, month } },
        create: { userId, year, month, xp: xpEarned, labsDone: 1 },
        update: { xp: { increment: xpEarned }, labsDone: { increment: 1 } },
      });

      res.status(201).json({
        submission: {
          id: submission.id,
          labId: submission.labId,
          score: submission.score,
          xpEarned: submission.xpEarned,
          submittedAt: submission.submittedAt,
        },
      });
    } catch (e) {
      next(e);
    }
  }
);

export default router;
