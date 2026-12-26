import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import labsRoutes from './routes/labs.js';
import meRoutes from './routes/me.js';
import leaderboardRoutes from './routes/leaderboard.js';
import adminRoutes from './routes/admin.js';
import friendsRoutes from './routes/friends.js';
import verifyRoutes from './routes/verify.js';
import pushRoutes from './routes/push.js';
import notificationsRoutes from './routes/notifications.js';
import { meAvatarRouter, avatarsRouter } from './routes/avatars.js';
import { meFcmRouter } from './routes/fcm.js';
import { startCrons } from './cron/index.js';
import { GRADES } from './utils/grades.js';
import { seasonInfo } from './utils/season.js';
import sandboxRoutes from './routes/sandbox.js';
import { initPush } from './utils/push.js';

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '32kb' }));
app.use(cookieParser());
app.use(
  pinoHttp({
    logger,
    autoLogging: env.NODE_ENV !== 'test',
  })
);

/** Liveness probe — must stay before rate limiters (Docker/K8s healthchecks). */
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'CyberQuest 365 API', ts: new Date().toISOString() });
});

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', messageKey: 'error.rateLimited' } },
});
app.use(globalLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', messageKey: 'error.rateLimited' } },
});

const submitLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', messageKey: 'error.rateLimited' } },
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', messageKey: 'error.rateLimited' } },
});

app.get('/api/grades', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ grades: GRADES, season: seasonInfo() });
});

app.use('/api/auth', authLimiter, authRoutes);
// Limiter must run before the labs router, which handles /submit itself.
app.use('/api/labs/:id/submit', submitLimiter);
app.use('/api/labs/:id/hints', submitLimiter);
app.use('/api/labs', labsRoutes);
app.use('/api/me/avatar', meAvatarRouter);
app.use('/api/me/fcm-token', meFcmRouter);
app.use('/api/me', meRoutes);
app.use('/api/avatars', avatarsRouter);
app.use('/api/sandbox/:token', sandboxRoutes);
app.use('/api/friends', friendsRoutes);
app.use('/api/verify', verifyRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/admin', adminLimiter, adminRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/notifications', notificationsRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', messageKey: 'error.notFound' } });
});

app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  initPush();
  startCrons();
  app.listen(env.PORT, () => {
    logger.info(`CyberQuest 365 API listening on :${env.PORT}`);
  });
}

export default app;
