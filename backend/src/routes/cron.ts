/**
 * FILE: Scheduled maintenance endpoint for Vercel Cron: GET /api/v1/cron/maintenance.
 * Retries pending confirmation e-mails and removes unused uploads. Protected by CRON_SECRET.
 */
import { timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import type { Context } from '../http/context.js';
import { AppError } from '../errors.js';
import { retryPending } from '../services/notifications.js';
import { cleanupOrphans } from '../services/uploads.js';

/** Called by Vercel Cron, which sends `Authorization: Bearer $CRON_SECRET`. Disabled when CRON_SECRET is unset. */
/**
 * WHAT:  Router factory for the maintenance job.
 * WHY:   Serverless hosts have no long-running timers (server.ts), so a cron calls this instead.
 * WHERE: app.ts -> v1.use('/cron').
 */
export function cronRoutes({ config, sendMail, storage }: Context) {
  const router = Router();
  router.get('/maintenance', async (req, res) => {
    if (!config.cronSecret) throw new AppError('NOT_FOUND', 'Route not found');
    const given = Buffer.from(req.headers.authorization ?? '');
    const expected = Buffer.from(`Bearer ${config.cronSecret}`);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      throw new AppError('UNAUTHENTICATED', 'Invalid cron credentials');
    }
    await retryPending(sendMail, config.mailFrom);
    res.json({ ok: true, removedUploads: await cleanupOrphans(storage) });
  });
  return router;
}
