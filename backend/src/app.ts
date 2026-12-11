/**
 * FILE: Builds the Express application: security middleware, file serving, health check and the /api/v1 route tree.
 * Used by: server.ts (long-running server), api/index.ts (Vercel function) and tests (via supertest).
 */
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import type { Context } from './http/context.js';
import { errorHandler } from './http/errors.js';
import { authRoutes } from './routes/auth.js';
import { organizationRoutes } from './routes/organization.js';
import { eventRoutes } from './routes/events.js';
import { publicRoutes } from './routes/public.js';
import { adminRoutes } from './routes/admin.js';
import { cronRoutes } from './routes/cron.js';
import { AppError } from './errors.js';

/**
 * WHAT:  Creates the Express app from a Context (config, mailer, storage).
 * WHY:   Taking dependencies as arguments (instead of importing singletons) makes the app testable and lets the same app run anywhere.
 * WHERE: server.ts, api/index.ts, tests/*.test.ts.
 */
export function createApp(context: Context) {
  const { config } = context;
  const app = express();
  app.set('trust proxy', config.trustProxy);
  // cross-origin: lets the frontend, on another origin, display uploaded images
  /**
   * WHAT:  Adds security headers; Cross-Origin-Resource-Policy is set to cross-origin.
   * WHY:   The Angular app runs on another origin (localhost:4200) and must be able to display images served by this API.
   * WHERE: Every request.
   */
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  /**
   * WHAT:  Allows the configured frontend origins to call the API with the Authorization header.
   * WHY:   Without CORS the browser blocks all calls from the Angular app.
   * WHERE: Every request. Origins come from CORS_ORIGINS in .env.
   */
  app.use(cors({ origin: config.corsOrigins, credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'] }));
  app.use(express.json({ limit: '200kb' }));
  /**
   * WHAT:  Serves uploaded files stored inside this app (MongoDB GridFS or local disk) at /uploads/<name>.
   * WHY:   Cloudinary and Vercel Blob return absolute https URLs, so only the local storages need this route.
   * WHERE: Event banners/logos/gallery when STORAGE=mongo or disk.
   */
  if (context.storage.open) {
    // Files kept in MongoDB are streamed from the database. Names are random UUIDs, so they never change.
    app.get('/uploads/:name', async (req, res) => {
      const file = await context.storage.open!(String(req.params.name));
      if (!file) throw new AppError('NOT_FOUND', 'File not found');
      res.set({ 'Content-Type': file.mime, 'Content-Length': String(file.size), 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
      file.stream.on('error', () => res.destroy()).pipe(res);
    });
  } else {
    app.use('/uploads', express.static(config.uploadDir, { index: false, dotfiles: 'deny' }));
  }

  /**
   * WHAT:  GET /health - reports whether MongoDB is connected.
   * WHY:   Used by load balancers, Docker and uptime monitors.
   * WHERE: Docker healthcheck, hosting platform, scripts/smoke.ts.
   */
  app.get('/health', (_req, res) => {
    const up = mongoose.connection.readyState === 1;
    res.status(up ? 200 : 503).json({ ok: up });
  });
  /**
   * WHAT:  Mounts every feature router under /api/v1.
   * WHY:   Versioned prefix lets the API change later without breaking existing clients. API_BASE in the Angular api.config.ts points here.
   * WHERE: Frontend ApiClient (core/api.client.ts).
   */
  const v1 = express.Router();
  v1.use('/auth', authRoutes(context));
  v1.use('/public', publicRoutes(context));
  v1.use('/admin', adminRoutes(context));
  v1.use('/cron', cronRoutes(context));
  v1.use('/events', eventRoutes(context));
  v1.use(organizationRoutes(context));
  app.use('/api/v1', v1);
  app.use(() => { throw new AppError('NOT_FOUND', 'Route not found'); });
  /**
   * WHAT:  Last middleware: turns any thrown error into { error: { code, message } } JSON.
   * WHY:   Gives the frontend one predictable error format.
   * WHERE: All routes.
   */
  app.use(errorHandler);
  return app;
}
