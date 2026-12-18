import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireAdmin, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Errors, AppError } from '../utils/errors.js';
import { Category } from '@prisma/client';
import { generateLabs2027, labFlag, hashFlag, toLabData } from '../utils/labs2027.js';
import { env } from '../config/env.js';
import { logAudit } from '../utils/audit.js';

const router = Router();

// Every /api/admin/* route requires an authenticated ADMIN.
// requireAdmin re-checks role + disabledAt in the DB on every request.
router.use(requireAuth, requireAdmin);

function flagSecret(): string {
  if (!env.FLAG_SECRET) {
    throw new AppError(500, 'CONFIG_MISSING', 'error.internal', { missing: 'FLAG_SECRET' });
  }
  return env.FLAG_SECRET;
}

/** Count of currently active (non-disabled) admins. */
async function activeAdminCount(): Promise<number> {
  return prisma.user.count({ where: { role: 'ADMIN', disabledAt: null } });
}

const userSelect = {
  id: true,
  email: true,
  pseudo: true,
  avatarUrl: true,
  role: true,
  disabledAt: true,
  createdAt: true,
  passwordHash: true,
} as const;

type SelectedUser = {
  id: string;
  email: string;
  pseudo: string;
  avatarUrl: string | null;
  role: 'USER' | 'ADMIN';
  disabledAt: Date | null;
  createdAt: Date;
  passwordHash: string | null;
};

/** Never expose passwordHash — derive the login type instead. */
function toAdminUser(u: SelectedUser) {
  return {
    id: u.id,
    email: u.email,
    pseudo: u.pseudo,
    avatarUrl: u.avatarUrl,
    role: u.role,
    disabledAt: u.disabledAt,
    createdAt: u.createdAt,
    loginType: (u.passwordHash ? 'password' : 'google') as 'password' | 'google',
  };
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

/** GET /api/admin/dashboard — aggregate stats for the admin overview. */
router.get('/dashboard', async (_req, res, next) => {
  try {
    const now = new Date();
    const year = now.getUTCFullYear();
    const startOfToday = new Date(now);
    startOfToday.setUTCHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [totalUsers, newUsers7d, submissionsToday, monthly, topRows] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.submission.count({ where: { submittedAt: { gte: startOfToday } } }),
      prisma.monthlyScore.groupBy({
        by: ['month'],
        where: { year },
        _sum: { labsDone: true },
      }),
      prisma.monthlyScore.groupBy({
        by: ['userId'],
        where: { year },
        _sum: { xp: true, labsDone: true },
        orderBy: { _sum: { xp: 'desc' } },
        take: 5,
      }),
    ]);

    const labsPerMonth = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      labsDone: monthly.find((m) => m.month === i + 1)?._sum.labsDone ?? 0,
    }));

    const topUserIds = topRows.map((r) => r.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: topUserIds } },
      select: { id: true, pseudo: true, avatarUrl: true },
    });
    const byId = new Map(users.map((u) => [u.id, u]));

    res.json({
      year,
      totalUsers,
      newUsers7d,
      submissionsToday,
      labsPerMonth,
      topPlayers: topRows.map((r, i) => ({
        rank: i + 1,
        userId: r.userId,
        pseudo: byId.get(r.userId)?.pseudo ?? '?',
        avatarUrl: byId.get(r.userId)?.avatarUrl ?? null,
        xp: r._sum.xp ?? 0,
        labsDone: r._sum.labsDone ?? 0,
      })),
    });
  } catch (e) {
    next(e);
  }
});

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

const usersQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().max(100).optional(),
  role: z.enum(['USER', 'ADMIN']).optional(),
  sort: z.enum(['createdAt', 'pseudo', 'email']).default('createdAt'),
  dir: z.enum(['asc', 'desc']).default('desc'),
});

/** GET /api/admin/users — paginated, searchable, sortable, role-filtered. */
router.get('/users', validate(usersQuery, 'query'), async (req, res, next) => {
  try {
    const { page, pageSize, q, role, sort, dir } = req.query as unknown as z.infer<typeof usersQuery>;
    const where = {
      ...(q
        ? {
            OR: [
              { pseudo: { contains: q, mode: 'insensitive' as const } },
              { email: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(role ? { role } : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: { [sort]: dir },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      users: rows.map(toAdminUser),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (e) {
    next(e);
  }
});

/** GET /api/admin/users/:id — profile, XP, submissions, friends, login type. */
router.get('/users/:id', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!user) return next(Errors.notFound('user'));

    const [submissions, friendsCount, recent] = await Promise.all([
      prisma.submission.findMany({
        where: { userId: id },
        select: { score: true, xpEarned: true },
      }),
      prisma.friendship.count({
        where: { OR: [{ requesterId: id }, { addresseeId: id }], status: 'ACCEPTED' },
      }),
      prisma.submission.findMany({
        where: { userId: id },
        select: { labId: true, score: true, xpEarned: true, submittedAt: true },
        orderBy: { submittedAt: 'desc' },
        take: 10,
      }),
    ]);

    const totalXp = submissions.reduce((s, x) => s + x.xpEarned, 0);
    const avgScore =
      submissions.length > 0
        ? Math.round((submissions.reduce((s, x) => s + x.score, 0) / submissions.length) * 10) / 10
        : null;

    res.json({
      user: toAdminUser(user),
      stats: {
        totalXp,
        labsCompleted: submissions.length,
        avgScore,
        friendsCount,
      },
      recentSubmissions: recent,
    });
  } catch (e) {
    next(e);
  }
});

const roleBody = z.object({ role: z.enum(['USER', 'ADMIN']) });

/** PATCH /api/admin/users/:id/role — with self-demotion and last-admin guards. */
router.patch('/users/:id/role', validate(roleBody), async (req: AuthRequest, res, next) => {
  try {
    const adminId = req.user!.sub;
    const targetId = req.params.id as string;
    const { role } = req.body as z.infer<typeof roleBody>;

    const target = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, pseudo: true, role: true, disabledAt: true },
    });
    if (!target) return next(Errors.notFound('user'));

    if (target.role === 'ADMIN' && role === 'USER') {
      if (targetId === adminId) return next(Errors.selfDemotion());
      if ((await activeAdminCount()) <= 1) return next(Errors.lastAdmin());
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { role },
      select: userSelect,
    });
    await logAudit({
      adminId,
      action: 'user.role_change',
      targetType: 'user',
      targetId,
      details: { from: target.role, to: role, pseudo: target.pseudo },
    });
    res.json({ user: toAdminUser(updated) });
  } catch (e) {
    next(e);
  }
});

const disabledBody = z.object({ disabled: z.boolean() });

/** PATCH /api/admin/users/:id/disabled — disable/enable an account. */
router.patch('/users/:id/disabled', validate(disabledBody), async (req: AuthRequest, res, next) => {
  try {
    const adminId = req.user!.sub;
    const targetId = req.params.id as string;
    const { disabled } = req.body as z.infer<typeof disabledBody>;

    const target = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, pseudo: true, role: true, disabledAt: true },
    });
    if (!target) return next(Errors.notFound('user'));

    if (disabled && target.role === 'ADMIN' && (await activeAdminCount()) <= 1) {
      return next(Errors.lastAdmin());
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { disabledAt: disabled ? new Date() : null },
      select: userSelect,
    });
    await logAudit({
      adminId,
      action: disabled ? 'user.disable' : 'user.enable',
      targetType: 'user',
      targetId,
      details: { pseudo: target.pseudo },
    });
    res.json({ user: toAdminUser(updated) });
  } catch (e) {
    next(e);
  }
});

const confirmPseudoBody = z.object({ confirmPseudo: z.string().min(1).max(40) });

/** POST /api/admin/users/:id/reset-progress — wipe submissions + scores (typed confirm). */
router.post(
  '/users/:id/reset-progress',
  validate(confirmPseudoBody),
  async (req: AuthRequest, res, next) => {
    try {
      const adminId = req.user!.sub;
      const targetId = req.params.id as string;
      const { confirmPseudo } = req.body as z.infer<typeof confirmPseudoBody>;

      const target = await prisma.user.findUnique({
        where: { id: targetId },
        select: { id: true, pseudo: true },
      });
      if (!target) return next(Errors.notFound('user'));
      if (target.pseudo.toLowerCase() !== confirmPseudo.toLowerCase()) {
        return next(Errors.confirmMismatch());
      }

      const [subs, scores, progress] = await prisma.$transaction([
        prisma.submission.deleteMany({ where: { userId: targetId } }),
        prisma.monthlyScore.deleteMany({ where: { userId: targetId } }),
        prisma.labProgress.deleteMany({ where: { userId: targetId } }),
      ]);

      await logAudit({
        adminId,
        action: 'user.reset_progress',
        targetType: 'user',
        targetId,
        details: {
          pseudo: target.pseudo,
          submissionsDeleted: subs.count,
          scoresDeleted: scores.count,
          progressDeleted: progress.count,
        },
      });
      res.json({
        ok: true,
        submissionsDeleted: subs.count,
        scoresDeleted: scores.count,
        progressDeleted: progress.count,
      });
    } catch (e) {
      next(e);
    }
  }
);

/** DELETE /api/admin/users/:id — hard delete (typed confirm, last-admin guard). */
router.delete('/users/:id', validate(confirmPseudoBody), async (req: AuthRequest, res, next) => {
  try {
    const adminId = req.user!.sub;
    const targetId = req.params.id as string;
    const { confirmPseudo } = req.body as z.infer<typeof confirmPseudoBody>;

    const target = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, pseudo: true, role: true, disabledAt: true },
    });
    if (!target) return next(Errors.notFound('user'));
    if (target.pseudo.toLowerCase() !== confirmPseudo.toLowerCase()) {
      return next(Errors.confirmMismatch());
    }
    if (target.role === 'ADMIN' && (await activeAdminCount()) <= 1) {
      return next(Errors.lastAdmin());
    }

    await prisma.user.delete({ where: { id: targetId } });
    await logAudit({
      adminId,
      action: 'user.delete',
      targetType: 'user',
      targetId,
      details: { pseudo: target.pseudo },
    });
    res.status(204).send();
  } catch (e) {
    next(e);
  }
});

// ---------------------------------------------------------------------------
// Labs
// ---------------------------------------------------------------------------

const labsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  month: z.coerce.number().int().min(1).max(12).optional(),
  category: z.nativeEnum(Category).optional(),
  state: z.enum(['locked', 'unlocked']).optional(),
});

/**
 * GET /api/admin/labs — filters + solve counts.
 * NEVER includes flagHash or the flag itself (use GET /labs/:id/flag, audited).
 */
router.get('/labs', validate(labsQuery, 'query'), async (req, res, next) => {
  try {
    const { page, pageSize, month, category, state } = req.query as unknown as z.infer<typeof labsQuery>;
    const now = new Date();
    const where = {
      ...(month ? { month } : {}),
      ...(category ? { category } : {}),
      ...(state ? { unlockAt: state === 'locked' ? { gt: now } : { lte: now } } : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.lab.count({ where }),
      prisma.lab.findMany({
        where,
        select: {
          id: true,
          dayOfYear: true,
          month: true,
          dayOfMonth: true,
          title: true,
          category: true,
          difficulty: true,
          xp: true,
          unlockAt: true,
          maxScore: true,
          challenge: true,
          variant: true,
          flagHash: true,
          _count: { select: { submissions: true } },
        },
        orderBy: { dayOfYear: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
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
        hasFlag: l.flagHash !== null,
      })),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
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

router.post('/labs', validate(createLabSchema), async (req: AuthRequest, res, next) => {
  try {
    const data = req.body as z.infer<typeof createLabSchema>;
    const lab = await prisma.lab.create({
      data: { ...data, unlockAt: new Date(data.unlockAt) },
    });
    await logAudit({
      adminId: req.user!.sub,
      action: 'lab.create',
      targetType: 'lab',
      targetId: lab.id,
      details: { title: lab.title, month: lab.month },
    });
    res.status(201).json({ lab });
  } catch (e) {
    next(e);
  }
});

const updateLabSchema = z
  .object({
    title: z.string().min(3).max(200).optional(),
    category: z.nativeEnum(Category).optional(),
    difficulty: z.number().int().min(1).max(5).optional(),
    xp: z.number().int().min(50).max(1000).optional(),
    unlockAt: z.string().datetime().optional(),
    maxScore: z.number().int().min(1).max(100).optional(),
    description: z.string().max(5000).nullable().optional(),
    theory: z.string().max(20000).nullable().optional(),
  })
  .refine((b) => Object.keys(b).length > 0, { message: 'No fields to update' });

/** PATCH /api/admin/labs/:id — edit lab metadata (never the flag). */
router.patch('/labs/:id', validate(updateLabSchema), async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const body = req.body as z.infer<typeof updateLabSchema>;

    const existing = await prisma.lab.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return next(Errors.notFound('lab'));

    const data: Record<string, unknown> = { ...body };
    if (body.unlockAt !== undefined) data.unlockAt = new Date(body.unlockAt);

    const updated = await prisma.lab.update({ where: { id }, data });
    await logAudit({
      adminId: req.user!.sub,
      action: 'lab.update',
      targetType: 'lab',
      targetId: id,
      details: { changed: Object.keys(body) },
    });
    res.json({ lab: updated });
  } catch (e) {
    next(e);
  }
});

router.post('/labs/:id/unlock', async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const lab = await prisma.lab.findUnique({ where: { id } });
    if (!lab) return next(Errors.notFound('lab'));
    const updated = await prisma.lab.update({
      where: { id },
      data: { unlockAt: new Date() },
    });
    await logAudit({
      adminId: req.user!.sub,
      action: 'lab.unlock',
      targetType: 'lab',
      targetId: id,
      details: { title: lab.title },
    });
    res.json({ lab: updated });
  } catch (e) {
    next(e);
  }
});

/** POST /api/admin/labs/:id/rotate-flag — re-derive this lab's flagHash. */
router.post('/labs/:id/rotate-flag', async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const lab = await prisma.lab.findUnique({ where: { id }, select: { id: true, title: true } });
    if (!lab) return next(Errors.notFound('lab'));

    await prisma.lab.update({
      where: { id },
      data: { flagHash: hashFlag(labFlag(id, flagSecret())) },
    });
    await logAudit({
      adminId: req.user!.sub,
      action: 'lab.rotate_flag',
      targetType: 'lab',
      targetId: id,
      details: { title: lab.title },
    });
    res.json({ ok: true, labId: id });
  } catch (e) {
    next(e);
  }
});

/**
 * GET /api/admin/labs/:id/flag — reveal the flag to plant in the lab environment.
 * Every view is audited.
 */
router.get('/labs/:id/flag', async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const lab = await prisma.lab.findUnique({ where: { id }, select: { id: true, title: true } });
    if (!lab) return next(Errors.notFound('lab'));
    await logAudit({
      adminId: req.user!.sub,
      action: 'lab.flag_view',
      targetType: 'lab',
      targetId: id,
      details: { title: lab.title },
    });
    res.json({ labId: lab.id, flag: labFlag(lab.id, flagSecret()) });
  } catch (e) {
    next(e);
  }
});

// ---------------------------------------------------------------------------
// Danger zone
// ---------------------------------------------------------------------------

router.post('/recompute-rankings', async (req: AuthRequest, res, next) => {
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
    await logAudit({
      adminId: req.user!.sub,
      action: 'rankings.recompute',
      targetType: 'system',
      details: { year, months, updated },
    });
    res.json({ ok: true, updated });
  } catch (e) {
    next(e);
  }
});

/** POST /api/admin/rotate-flags — re-derive flagHash from FLAG_SECRET, keeping progress */
router.post('/rotate-flags', async (req: AuthRequest, res, next) => {
  try {
    const secret = flagSecret();
    const labs = await prisma.lab.findMany({ where: { flagHash: { not: null } }, select: { id: true } });
    await prisma.$transaction(
      labs.map((l) =>
        prisma.lab.update({ where: { id: l.id }, data: { flagHash: hashFlag(labFlag(l.id, secret)) } })
      )
    );
    await logAudit({
      adminId: req.user!.sub,
      action: 'flags.rotate',
      targetType: 'system',
      details: { rotated: labs.length },
    });
    res.json({ ok: true, rotated: labs.length });
  } catch (e) {
    next(e);
  }
});

const reseedSchema = z.object({
  previewUnlockCount: z.number().int().min(0).max(365).optional().default(0),
  wipeProgress: z.boolean().optional().default(true),
});

/** POST /api/admin/reseed-2027 */
router.post('/reseed-2027', validate(reseedSchema), async (req: AuthRequest, res, next) => {
  try {
    const { previewUnlockCount, wipeProgress } = req.body as z.infer<typeof reseedSchema>;

    if (wipeProgress) {
      await prisma.submission.deleteMany();
      await prisma.monthlyScore.deleteMany();
    }
    await prisma.lab.deleteMany();

    const rows = generateLabs2027({ previewUnlockCount });
    await prisma.lab.createMany({ data: rows.map(toLabData) });

    const unlocked = rows.filter((r) => r.unlockAt <= new Date()).length;

    await logAudit({
      adminId: req.user!.sub,
      action: 'season.reseed',
      targetType: 'system',
      details: { wipeProgress, previewUnlockCount, labsCreated: rows.length },
    });

    res.json({
      ok: true,
      year: 2027,
      labsCreated: rows.length,
      previewUnlockCount,
      currentlyUnlocked: unlocked,
      sample: rows.slice(0, 3).map((r) => ({ id: r.id, title: r.title, unlockAt: r.unlockAt })),
    });
  } catch (e) {
    next(e);
  }
});

// ---------------------------------------------------------------------------
// Audit log (read-only)
// ---------------------------------------------------------------------------

const auditQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  action: z.string().max(60).optional(),
  targetType: z.enum(['user', 'lab', 'system']).optional(),
  adminId: z.string().max(60).optional(),
});

/** GET /api/admin/audit — paginated, filterable, newest first. */
router.get('/audit', validate(auditQuery, 'query'), async (req, res, next) => {
  try {
    const { page, pageSize, action, targetType, adminId } = req.query as unknown as z.infer<typeof auditQuery>;
    const where = {
      ...(action ? { action } : {}),
      ...(targetType ? { targetType } : {}),
      ...(adminId ? { adminId } : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.adminAudit.count({ where }),
      prisma.adminAudit.findMany({
        where,
        include: { admin: { select: { pseudo: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      entries: rows.map((r) => ({
        id: r.id,
        adminId: r.adminId,
        adminPseudo: r.admin?.pseudo ?? null,
        action: r.action,
        targetType: r.targetType,
        targetId: r.targetId,
        details: r.details,
        createdAt: r.createdAt,
      })),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (e) {
    next(e);
  }
});

export default router;
