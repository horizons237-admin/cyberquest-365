import { prisma } from '../config/prisma.js';
import { sendPushToUser, sendPushToAll } from './push.js';
import { logger } from '../config/logger.js';

interface NotifyParams {
  userId: string;
  /** e.g. quest_unlock, friend_request, friend_accepted, grade_update, system */
  type: string;
  title: string;
  body: string;
  url?: string;
}

/** Creates the in-app notification and sends the matching push in one call. */
export async function notifyUser({ userId, type, title, body, url }: NotifyParams) {
  // 1. Persiste la notification in-app (toujours, même si le push échoue)
  const notification = await prisma.notification.create({
    data: { userId, type, title, body, url },
  });

  // 2. Envoie le push — un échec ici ne doit jamais faire échouer la création
  try {
    await sendPushToUser(userId, { title, body, url });
  } catch (err) {
    logger.warn({ err, userId, notificationId: notification.id }, 'push send failed in notifyUser');
  }

  return notification;
}

interface NotifyAllParams {
  type: string;
  title: string;
  body: string;
  url?: string;
}

/** Same as notifyUser but for every user at once (e.g. daily quest unlock). */
export async function notifyAll({ type, title, body, url }: NotifyAllParams) {
  const users = await prisma.user.findMany({ select: { id: true } });

  if (users.length > 0) {
    await prisma.notification.createMany({
      data: users.map((u) => ({ userId: u.id, type, title, body, url })),
    });
  }

  let pushResult = { sent: 0, failed: 0 };
  try {
    pushResult = await sendPushToAll({ title, body, url });
  } catch (err) {
    logger.warn({ err }, 'push send failed in notifyAll');
  }

  return { notified: users.length, push: pushResult };
}
