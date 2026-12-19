import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Errors, AppError } from '../utils/errors.js';
import { Category } from '@prisma/client';
import { generateLabs2027, labFlag, hashFlag, toLabData } from '../utils/labs2027.js';
import { env } from '../config/env.js';
import { isTestPhase, SEASON_START, SEASON_RESET_AT } from '../utils/season.js';

const router = Router();

router.use(requireAuth, requireAdmin);

function flagSecret(): string {
  if (!env.FLAG_SECRET) {
    throw new AppError(500, 'CONFIG_MISSING', 'error.internal', { missing: 'FLAG_SECRET' });
  }
  return env.FLAG_SECRET;
}

const createLabSchema = z.object({
  id: z.string().regex(/^Q\d{3}$/),
  dayOfYear: z.number().int().min(1).max(365),
  month: z.number().int().min(1).max(12),
  dayOfMonth: z.number().int().min(1).max(31),
  title: z.string().min(3).max(200),
  category: z.nativeEnum(Category),
  difficulty: z.number().int().min(1).max(5),
  xp: z.number().int().min(50).max(1000),
  unlockAt: z.string().datetime(),
  maxScore: z.number().int().min(1).max(100).default(100),
  description: z.string().max(5000).optional(),
});

router.post('/labs', validate(createLabSchema), async (req, res, next) => {
  try {
    const data = req.body as z.infer<typeof createLabSchema>;
    const lab = await prisma.lab.create({
      data: { ...data, unlockAt: new Date(data.unlockAt) },
    });
    res.status(201).json({ lab });
  } catch (e) {
    next(e);
  }
});

router.post('/labs/:id/unlock', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const lab = await prisma.lab.findUnique({ where: { id } });
    if (!lab) return next(Errors.notFound('lab'));
    const updated = await prisma.lab.update({
      where: { id },
      data: { unlockAt: new Date() },
    });
    res.json({ lab: updated });
  } catch (e) {
    next(e);
  }
});

router.post('/recompute-rankings', async (req, res, next) => {
  try {
    const body = z
      .object({
        year: z.number().int().optional(),
        month: z.number().int().min(1).max(12).optional(),
      })
      .parse(req.body ?? {});

    const year = body.year ?? new Date().getUTCFullYear();
    const months = body.month ? [body.month] : Array.from({ length: 12 }, (_, i) => i + 1);

    let updated = 0;
    for (const month of months) {
      const rows = await prisma.monthlyScore.findMany({
        where: { year, month },
        orderBy: [{ xp: 'desc' }, { labsDone: 'desc' }],
      });
      for (let i = 0; i < rows.length; i++) {
        await prisma.monthlyScore.update({
          where: { id: rows[i].id },
          data: { rank: i + 1 },
        });
        updated++;
      }
    }
    res.json({ ok: true, updated });
  } catch (e) {
    next(e);
  }
});

router.get('/labs/:id/flag', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const lab = await prisma.lab.findUnique({ where: { id }, select: { id: true } });
    if (!lab) return next(Errors.notFound('lab'));
    res.json({ labId: lab.id, flag: labFlag(lab.id, flagSecret()) });
  } catch (e) {
    next(e);
  }
});

router.post('/rotate-flags', async (_req, res, next) => {
  try {
    const secret = flagSecret();
    const labs = await prisma.lab.findMany({ where: { flagHash: { not: null } }, select: { id: true } });
    await prisma.$transaction(
      labs.map((l) =>
        prisma.lab.update({ where: { id: l.id }, data: { flagHash: hashFlag(labFlag(l.id, secret)) } })
      )
    );
    res.json({ ok: true, rotated: labs.length });
  } catch (e) {
    next(e);
  }
});

const reseedSchema = z.object({
  previewUnlockCount: z.number().int().min(0).max(365).optional().default(0),
  wipeProgress: z.boolean().optional().default(true),
  /**
   * When true (default while test phase), unlock one playable quest per day from today UTC
   * through 31 Dec of the current year. Progress remains throw-away until SEASON_RESET.
   */
  testPhaseDaily: z.boolean().optional(),
  /** ISO date (UTC) for the first test quest day; default = today UTC */
  testDailyFrom: z.string().datetime().optional(),
});

/** POST /api/admin/reseed-2027 */
router.post('/reseed-2027', validate(reseedSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof reseedSchema>;
    const { previewUnlockCount, wipeProgress } = body;

    const useTestDaily =
      body.testPhaseDaily !== undefined ? body.testPhaseDaily : isTestPhase();

    let testDailyFrom: Date | undefined;
    if (useTestDaily) {
      if (body.testDailyFrom) {
        testDailyFrom = new Date(body.testDailyFrom);
      } else {
        const n = new Date();
        testDailyFrom = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 0, 0, 0));
      }
    }

    if (wipeProgress) {
      await prisma.submission.deleteMany();
      await prisma.monthlyScore.deleteMany();
      await prisma.labProgress.deleteMany();
    }
    await prisma.lab.deleteMany();

    const rows = generateLabs2027({
      previewUnlockCount: testDailyFrom ? 0 : previewUnlockCount,
      testDailyFrom,
    });
    await prisma.lab.createMany({ data: rows.map(toLabData) });

    const unlocked = rows.filter((r) => r.unlockAt <= new Date()).length;
    const playable = rows.filter((r) => r.challenge).length;
    const testWindow = testDailyFrom
      ? rows.filter((r) => r.unlockAt.getUTCFullYear() === testDailyFrom!.getUTCFullYear() && r.unlockAt.getUTCMonth() === 11)
      : [];

    res.json({
      ok: true,
      year: 2027,
      labsCreated: rows.length,
      playableChallenges: playable,
      previewUnlockCount: testDailyFrom ? 0 : previewUnlockCount,
      testPhaseDaily: !!testDailyFrom,
      testDailyFrom: testDailyFrom?.toISOString() ?? null,
      testDaysScheduled: testDailyFrom
        ? rows.filter((r) => r.unlockAt >= testDailyFrom! && r.unlockAt <= new Date(Date.UTC(testDailyFrom!.getUTCFullYear(), 11, 31))).length
        : 0,
      currentlyUnlocked: unlocked,
      season: {
        testPhase: isTestPhase(),
        seasonStart: SEASON_START.toISOString(),
        seasonResetAt: SEASON_RESET_AT.toISOString(),
        note: 'All XP / submissions are wiped at SEASON_RESET_AT; the calendar is rebuilt with real 2027 unlock dates.',
      },
      sample: rows.slice(0, 5).map((r) => ({
        id: r.id,
        title: r.title,
        challenge: r.challenge,
        variant: r.variant,
        unlockAt: r.unlockAt,
      })),
      decemberTestSample: testWindow.slice(0, 5).map((r) => ({
        id: r.id,
        unlockAt: r.unlockAt,
        challenge: r.challenge,
      })),
    });
  } catch (e) {
    next(e);
  }
});

export default router;
