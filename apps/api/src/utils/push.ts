/** Web Push helpers — no-op when VAPID keys are not configured. */
import webpush from 'web-push';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let configured = false;

export function isPushConfigured(): boolean {
  return !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
}

export function initPush(): void {
  if (!isPushConfigured()) {
    logger.warn('Web Push disabled — set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY');
    return;
  }
  webpush.setVapidDetails(
    env.VAPID_SUBJECT || 'mailto:admin@cyberquest365.horizons237.info',
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY
  );
  configured = true;
  logger.info('Web Push (VAPID) configured');
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

export async function sendPushToAll(payload: PushPayload): Promise<{ sent: number; failed: number }> {
  if (!configured) return { sent: 0, failed: 0 };

  const subs = await prisma.pushSubscription.findMany();
  let sent = 0;
  let failed = 0;
  const body = JSON.stringify(payload);

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth },
          },
          body,
          { TTL: 60 * 60 * 12 }
        );
        sent++;
      } catch (err: unknown) {
        failed++;
        const status = (err as { statusCode?: number }).statusCode;
        // Gone / Not Found → drop subscription
        if (status === 404 || status === 410) {
          await prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
        } else {
          logger.warn({ err, endpoint: s.endpoint.slice(0, 48) }, 'push send failed');
        }
      }
    })
  );

  return { sent, failed };
}

export async function sendPushToUser(
  userId: string,
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  if (!configured) return { sent: 0, failed: 0 };

  const subs = await prisma.pushSubscription.findMany({ where: { userId } });
  let sent = 0;
  let failed = 0;
  const body = JSON.stringify(payload);

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth },
          },
          body,
          { TTL: 60 * 60 * 12 }
        );
        sent++;
      } catch (err: unknown) {
        failed++;
        const status = (err as { statusCode?: number }).statusCode;
        // Gone / Not Found → drop subscription
        if (status === 404 || status === 410) {
          await prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
        } else {
          logger.warn({ err, endpoint: s.endpoint.slice(0, 48) }, 'push send failed');
        }
      }
    })
  );

  return { sent, failed };
}
