import type { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma.js';
import { verifyAccessToken, type AccessPayload } from '../utils/auth.js';
import { Errors } from '../utils/errors.js';

export interface AuthRequest extends Request {
  user?: AccessPayload;
}

export function requireAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(Errors.unauthorized());
  }
  try {
    const token = header.slice(7);
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(Errors.unauthorized());
  }
}

/**
 * Admin guard. The JWT role is only a fast pre-filter: the authoritative check
 * re-reads the user from the DB so a demoted or disabled admin loses access
 * immediately, without waiting for the 15-minute token to expire.
 */
export async function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) return next(Errors.unauthorized());
  if (req.user.role !== 'ADMIN') return next(Errors.forbidden());
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      select: { role: true, disabledAt: true },
    });
    if (!user || user.disabledAt !== null || user.role !== 'ADMIN') {
      return next(Errors.forbidden());
    }
    next();
  } catch (e) {
    next(e);
  }
}

/** Optional auth — attaches user if valid token present */
export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      req.user = verifyAccessToken(header.slice(7));
    } catch {
      // ignore invalid token
    }
  }
  next();
}
