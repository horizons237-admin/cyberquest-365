import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Errors, AppError } from '../utils/errors.js';
import { Category, Role } from '@prisma/client';
import { generateLabs2027, labFlag, hashFlag, toLabData } from '../utils/labs2027.js';
import { env } from '../config/env.js';
import { isTestPhase, SEASON_START, SEASON_RESET_AT } from '../utils/season.js';

const router = Router();

router.use(requireAuth, requireAdmin);

const DISABLED_KEY = 'admin:disabled-users';
const AUDIT_KEY = 'admin:audit-log';

function flagSecret(): string {
  if (!env.FLAG_SECRET) {
    throw new AppError(500, 'CONFIG_MISSING', 'error.internal', { missing: 'FLAG_SECRET' });
  }
  return env.FLAG_SECRET;
}

async function getDisabledIds(): Promise<Set<string>> {
  const row = await prisma.appState.findUnique({ where: { key: DISABLED_KEY } });
  if (!row?.value) return new Set();
  try {
    const arr = JSON.parse(row.value) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

async function setDisabledIds(ids: Set<string>) {
  const value = JSON.stringify([...ids]);
  await prisma.appState.upsert({
    where: { key: DISABLED_KEY },
    create: { key: DISABLED_KEY, value },
    update: { value },
  });
}

type AuditEntry = {
  id: string;
  at: string;
  action: string;
  adminId: string;
  adminPseudo: string;
  target?: string;
  details?: string;
};

async function appendAudit(entry: Omit<AuditEntry, 'id' | 'at'>) {
  const row = await prisma.appState.findUnique({ where: { key: AUDIT_KEY } });
  let list: AuditEntry[] = [];
  try {
    list = row?.value ? (JSON.parse(row.value) as AuditEntry[]) : [];
    if (!Array.isArray(list)) list = [];
  } catch {
    list = [];
  }
  list.unshift({
    id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    ...entry,
  });
  list = list.slice(0, 500);
  await prisma.appState.upsert({
    where: { key: AUDIT_KEY },
    create: { key: AUDIT_KEY, value: JSON.stringify(list) },
    update: { value: JSON.stringify(list) },
  });
}

function adminActor(req: { user?: { id: string; pseudo?: string } }) {
  return {
    adminId: req.user?.id ?? 'unknown',
    adminPseudo: req.user?.pseudo ?? 'admin',
  };
}

/** GET /api/admin/dashboard */
router.get('/dashboard', async (_req, res, next) => {
  try {
    const now = new Date();
    const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const weekAgo = new Date(now.getTime() - 7 * 86400000);

    const [totalUsers, newUsers7d, submissionsToday, monthGroups, topAgg] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.submission.count({ where: { submittedAt: { gte: dayStart } } }),
      prisma.submission.groupBy({
        by: ['labId'],
        _count: { labId: true },
      }),
      prisma.submission.groupBy({
        by: ['userId'],
        _sum: { xpEarned: true },
        _count: { labId: true },
        orderBy: { _sum: { xpEarned: 'desc' } },
        take: 10,
      }),
    ]);

    const labIds = monthGroups.map((g) => g.labId);
    const labs = labIds.length
      ? await prisma.lab.findMany({ where: { id: { in: labIds } }, select: { id: true, month: true } })
      : [];
    const labMonth = new Map(labs.map((l) => [l.id, l.month]));
    const perMonth = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, labsDone: 0 }));
    for (const g of monthGroups) {
      const m = labMonth.get(g.labId);
      if (m && m >= 1 && m <= 12) perMonth[m - 1].labsDone += g._count.labId;
    }

    const userIds = topAgg.map((t) => t.userId);
    const users = userIds.length
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, pseudo: true, avatarUrl: true },
        })
      : [];
    const byId = new Map(users.map((u) => [u.id, u]));
    const topPlayers = topAgg.map((t, i) => ({
      rank: i + 1,
      userId: t.userId,
      pseudo: byId.get(t.userId)?.pseudo ?? '?',
      avatarUrl: byId.get(t.userId)?.avatarUrl ?? null,
      xp: t._sum.xpEarned ?? 0,
      labsDone: t._count.labId,
    }));

    res.json({
      totalUsers,
      newUsers7d,
      submissionsToday,
      labsPerMonth: perMonth,
      topPlayers,
      season: {
        testPhase: isTestPhase(),
        seasonStart: SEASON_START.toISOString(),
        seasonResetAt: SEASON_RESET_AT.toISOString(),
      },
    });
  } catch (e) {
    next(e);
  }
});

/** GET /api/admin/users */
router.get('/users', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20));
    const q = String(req.query.q ?? '').trim();
    const role = req.query.role === 'ADMIN' || req.query.role === 'USER' ? (req.query.role as Role) : undefined;
    const sort = String(req.query.sort ?? 'createdAt');
    const dir = req.query.dir === 'asc' ? 'asc' : 'desc';

    const where = {
      ...(role ? { role } : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' as const } },
              { pseudo: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const orderBy =
      sort === 'pseudo'
        ? { pseudo: dir as 'asc' | 'desc' }
        : sort === 'email'
          ? { email: dir as 'asc' | 'desc' }
          : { createdAt: dir as 'asc' | 'desc' };

    const [total, rows, disabled] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          email: true,
          pseudo: true,
          role: true,
          avatarUrl: true,
          createdAt: true,
          _count: { select: { submissions: true } },
        },
      }),
      getDisabledIds(),
    ]);

    res.json({
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      users: rows.map((u) => ({
        id: u.id,
        email: u.email,
        pseudo: u.pseudo,
        role: u.role,
        avatarUrl: u.avatarUrl,
        createdAt: u.createdAt,
        labsDone: u._count.submissions,
        disabled: disabled.has(u.id),
      })),
    });
  } catch (e) {
    next(e);
  }
});

/** GET /api/admin/users/:id */
router.get('/users/:id', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const u = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        pseudo: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
        _count: { select: { submissions: true } },
      },
    });
    if (!u) return next(Errors.notFound('user'));
    const disabled = await getDisabledIds();
    res.json({
      user: {
        id: u.id,
        email: u.email,
        pseudo: u.pseudo,
        role: u.role,
        avatarUrl: u.avatarUrl,
        createdAt: u.createdAt,
        labsDone: u._count.submissions,
        disabled: disabled.has(u.id),
      },
    });
  } catch (e) {
    next(e);
  }
});

/** PATCH /api/admin/users/:id/role */
router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const body = z.object({ role: z.enum(['USER', 'ADMIN']) }).parse(req.body);
    const u = await prisma.user.update({ where: { id }, data: { role: body.role } });
    await appendAudit({ ...adminActor(req as never), action: 'user.role', target: u.pseudo, details: body.role });
    res.json({ user: { id: u.id, pseudo: u.pseudo, role: u.role } });
  } catch (e) {
    next(e);
  }
});

/** PATCH /api/admin/users/:id/disabled */
router.patch('/users/:id/disabled', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const body = z.object({ disabled: z.boolean() }).parse(req.body);
    const u = await prisma.user.findUnique({ where: { id }, select: { id: true, pseudo: true } });
    if (!u) return next(Errors.notFound('user'));
    const set = await getDisabledIds();
    if (body.disabled) set.add(id);
    else set.delete(id);
    await setDisabledIds(set);
    await appendAudit({
      ...adminActor(req as never),
      action: body.disabled ? 'user.disable' : 'user.enable',
      target: u.pseudo,
    });
    res.json({ user: { id: u.id, pseudo: u.pseudo, disabled: body.disabled } });
  } catch (e) {
    next(e);
  }
});

/** POST /api/admin/users/:id/reset-progress */
router.post('/users/:id/reset-progress', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const body = z.object({ confirmPseudo: z.string().min(1) }).parse(req.body);
    const u = await prisma.user.findUnique({ where: { id }, select: { id: true, pseudo: true } });
    if (!u) return next(Errors.notFound('user'));
    if (u.pseudo !== body.confirmPseudo) return next(Errors.validation({ confirmPseudo: ['mismatch'] }));
    await prisma.$transaction([
      prisma.submission.deleteMany({ where: { userId: id } }),
      prisma.monthlyScore.deleteMany({ where: { userId: id } }),
      prisma.labProgress.deleteMany({ where: { userId: id } }),
    ]);
    await appendAudit({ ...adminActor(req as never), action: 'user.resetProgress', target: u.pseudo });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

/** DELETE /api/admin/users/:id */
router.delete('/users/:id', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const body = z.object({ confirmPseudo: z.string().min(1) }).parse(req.body ?? {});
    const u = await prisma.user.findUnique({ where: { id }, select: { id: true, pseudo: true } });
    if (!u) return next(Errors.notFound('user'));
    if (u.pseudo !== body.confirmPseudo) return next(Errors.validation({ confirmPseudo: ['mismatch'] }));
    await prisma.user.delete({ where: { id } });
    const set = await getDisabledIds();
    if (set.delete(id)) await setDisabledIds(set);
    await appendAudit({ ...adminActor(req as never), action: 'user.delete', target: u.pseudo });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

/** GET /api/admin/labs */
router.get('/labs', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20));
    const month = req.query.month ? Number(req.query.month) : undefined;
    const category = req.query.category ? String(req.query.category) : undefined;
    const state = String(req.query.state ?? '');
    const now = new Date();

    const where: Record<string, unknown> = {};
    if (month && month >= 1 && month <= 12) where.month = month;
    if (category && Object.values(Category).includes(category as Category)) where.category = category;
    if (state === 'locked') where.unlockAt = { gt: now };
    if (state === 'unlocked') where.unlockAt = { lte: now };
    if (state === 'playable') where.challenge = { not: null };
    if (state === 'soon') where.challenge = null;

    const [total, rows] = await Promise.all([
      prisma.lab.count({ where }),
      prisma.lab.findMany({
        where,
        orderBy: { dayOfYear: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { _count: { select: { submissions: true } } },
      }),
    ]);

    res.json({
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      labs: rows.map((l) => ({
        id: l.id,
        dayOfYear: l.dayOfYear,
        month: l.month,
        dayOfMonth: l.dayOfMonth,
        title: l.title,
        category: l.category,
        difficulty: l.difficulty,
        xp: l.xp,
        unlockAt: l.unlockAt,
        maxScore: l.maxScore,
        challenge: l.challenge,
        variant: l.variant,
        solves: l._count.submissions,
        state: !l.challenge ? 'soon' : l.unlockAt > now ? 'locked' : 'unlocked',
      })),
    });
  } catch (e) {
    next(e);
  }
});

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
    await appendAudit({ ...adminActor(req as never), action: 'lab.create', target: lab.id });
    res.status(201).json({ lab });
  } catch (e) {
    next(e);
  }
});

const patchLabSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(5000).optional().nullable(),
  difficulty: z.number().int().min(1).max(5).optional(),
  xp: z.number().int().min(50).max(1000).optional(),
  unlockAt: z.string().datetime().optional(),
  maxScore: z.number().int().min(1).max(100).optional(),
  category: z.nativeEnum(Category).optional(),
});

router.patch('/labs/:id', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const body = patchLabSchema.parse(req.body);
    const data: Record<string, unknown> = { ...body };
    if (body.unlockAt) data.unlockAt = new Date(body.unlockAt);
    const lab = await prisma.lab.update({ where: { id }, data });
    await appendAudit({ ...adminActor(req as never), action: 'lab.patch', target: id });
    res.json({ lab });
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
    await appendAudit({ ...adminActor(req as never), action: 'lab.unlock', target: id });
    res.json({ lab: updated });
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

/** GET /api/admin/audit */
router.get('/audit', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20));
    const action = String(req.query.action ?? '').trim();
    const row = await prisma.appState.findUnique({ where: { key: AUDIT_KEY } });
    let list: AuditEntry[] = [];
    try {
      list = row?.value ? (JSON.parse(row.value) as AuditEntry[]) : [];
      if (!Array.isArray(list)) list = [];
    } catch {
      list = [];
    }
    if (action) list = list.filter((e) => e.action === action);
    const total = list.length;
    const slice = list.slice((page - 1) * pageSize, page * pageSize);
    res.json({
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      entries: slice.map((e) => ({
        id: e.id,
        action: e.action,
        admin: e.adminPseudo,
        target: e.target ?? null,
        details: e.details ?? null,
        createdAt: e.at,
      })),
    });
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
    await appendAudit({ ...adminActor(req as never), action: 'rankings.recompute', details: String(updated) });
    res.json({ ok: true, updated });
  } catch (e) {
    next(e);
  }
});

router.post('/rotate-flags', async (req, res, next) => {
  try {
    const secret = flagSecret();
    const labs = await prisma.lab.findMany({ where: { flagHash: { not: null } }, select: { id: true } });
    await prisma.$transaction(
      labs.map((l) =>
        prisma.lab.update({ where: { id: l.id }, data: { flagHash: hashFlag(labFlag(l.id, secret)) } })
      )
    );
    await appendAudit({ ...adminActor(req as never), action: 'flags.rotate', details: String(labs.length) });
    res.json({ ok: true, rotated: labs.length });
  } catch (e) {
    next(e);
  }
});

const reseedSchema = z.object({
  previewUnlockCount: z.number().int().min(0).max(365).optional().default(0),
  wipeProgress: z.boolean().optional().default(true),
  testPhaseDaily: z.boolean().optional(),
  testDailyFrom: z.string().datetime().optional(),
});

router.post('/reseed-2027', validate(reseedSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof reseedSchema>;
    const { previewUnlockCount, wipeProgress } = body;

    const useTestDaily = body.testPhaseDaily !== undefined ? body.testPhaseDaily : isTestPhase();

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
      ? rows.filter(
          (r) =>
            r.unlockAt.getUTCFullYear() === testDailyFrom!.getUTCFullYear() && r.unlockAt.getUTCMonth() === 11
        )
      : [];

    await appendAudit({
      ...adminActor(req as never),
      action: 'labs.reseed',
      details: `labs=${rows.length};testDaily=${!!testDailyFrom}`,
    });

    res.json({
      ok: true,
      year: 2027,
      labsCreated: rows.length,
      playableChallenges: playable,
      previewUnlockCount: testDailyFrom ? 0 : previewUnlockCount,
      testPhaseDaily: !!testDailyFrom,
      testDailyFrom: testDailyFrom?.toISOString() ?? null,
      testDaysScheduled: testDailyFrom
        ? rows.filter(
            (r) =>
              r.unlockAt >= testDailyFrom! &&
              r.unlockAt <= new Date(Date.UTC(testDailyFrom!.getUTCFullYear(), 11, 31))
          ).length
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
