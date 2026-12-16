import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { validate } from '../middleware/validate.js';
import { optionalAuth, type AuthRequest } from '../middleware/auth.js';
import { gradeFromXp } from '../utils/grades.js';

const router = Router();

const querySchema = z.object({
  scope: z.enum(['month', 'year', 'all']).default('month'),
  year: z.coerce.number().int().min(2020).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

router.get('/', optionalAuth, validate(querySchema, 'query'), async (req: AuthRequest, res, next) => {
  try {
    const { scope, limit } = req.query as unknown as z.infer<typeof querySchema>;
    const year = (req.query as unknown as z.infer<typeof querySchema>).year ?? new Date().getUTCFullYear();
    const month = (req.query as unknown as z.infer<typeof querySchema>).month ?? new Date().getUTCMonth() + 1;
    const currentUserId = req.user?.sub;

    if (scope === 'month') {
      const rows = await prisma.monthlyScore.findMany({
        where: { year, month },
        orderBy: [{ xp: 'desc' }, { labsDone: 'desc' }],
        take: limit,
        include: {
          user: { select: { id: true, pseudo: true, avatarUrl: true } },
        },
      });

      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;
      const prevRows = await prisma.monthlyScore.findMany({
        where: { year: prevYear, month: prevMonth },
        select: { userId: true, rank: true },
      });
      const prevRankMap = new Map(prevRows.map((r) => [r.userId, r.rank]));

      const entries = rows.map((r, idx) => {
        const rank = r.rank ?? idx + 1;
        const prevRank = prevRankMap.get(r.userId);
        let variation: number | null = null;
        if (prevRank != null && rank != null) {
          variation = prevRank - rank;
        }
        const grade = gradeFromXp(r.xp);
        return {
          rank,
          userId: r.user.id,
          pseudo: r.user.pseudo,
          avatarUrl: r.user.avatarUrl,
          xp: r.xp,
          labsDone: r.labsDone,
          grade: { id: grade.id, labelKey: grade.labelKey },
          variation,
          isCurrentUser: r.user.id === currentUserId,
        };
      });

      return res.json({ scope: 'month', year, month, entries });
    }

    if (scope === 'year') {
      const aggregates = await prisma.monthlyScore.groupBy({
        by: ['userId'],
        where: { year },
        _sum: { xp: true, labsDone: true },
        orderBy: { _sum: { xp: 'desc' } },
        take: limit,
      });

      const userIds = aggregates.map((a) => a.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, pseudo: true, avatarUrl: true },
      });
      const userMap = new Map(users.map((u) => [u.id, u]));

      const entries = aggregates.map((a, idx) => {
        const u = userMap.get(a.userId)!;
        const xp = a._sum.xp ?? 0;
        const grade = gradeFromXp(xp);
        return {
          rank: idx + 1,
          userId: u.id,
          pseudo: u.pseudo,
          avatarUrl: u.avatarUrl,
          xp,
          labsDone: a._sum.labsDone ?? 0,
          grade: { id: grade.id, labelKey: grade.labelKey },
          variation: null,
          isCurrentUser: u.id === currentUserId,
        };
      });

      return res.json({ scope: 'year', year, entries });
    }

    const aggregates = await prisma.submission.groupBy({
      by: ['userId'],
      _sum: { xpEarned: true },
      _count: true,
      orderBy: { _sum: { xpEarned: 'desc' } },
      take: limit,
    });

    const userIds = aggregates.map((a) => a.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, pseudo: true, avatarUrl: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    const entries = aggregates.map((a, idx) => {
      const u = userMap.get(a.userId)!;
      const xp = a._sum.xpEarned ?? 0;
      const grade = gradeFromXp(xp);
      return {
        rank: idx + 1,
        userId: u.id,
        pseudo: u.pseudo,
        avatarUrl: u.avatarUrl,
        xp,
        labsDone: a._count,
        grade: { id: grade.id, labelKey: grade.labelKey },
        variation: null,
        isCurrentUser: u.id === currentUserId,
      };
    });

    res.json({ scope: 'all', entries });
  } catch (e) {
    next(e);
  }
});

export default router;
