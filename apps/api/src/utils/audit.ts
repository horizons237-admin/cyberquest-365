import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';

export type AuditTargetType = 'user' | 'lab' | 'system';

/**
 * Append an entry to the admin audit log.
 * Never throws: an audit failure must not break the admin action itself,
 * but it is logged so operators notice.
 */
export async function logAudit(params: {
  adminId: string;
  action: string;
  targetType: AuditTargetType;
  targetId?: string | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    await prisma.adminAudit.create({
      data: {
        adminId: params.adminId,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId ?? null,
        details: params.details ? (params.details as object) : undefined,
      },
    });
  } catch (e) {
    logger.error({ err: e, action: params.action }, 'Failed to write admin audit entry');
  }
}
