/**
 * FILE: Shared HTTP helpers: dependency Context, authentication middleware, request helpers and the rate limiter.
 */
import type { Request, RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { Config } from '../config.js';
import { authenticate, type Role } from '../services/auth.js';
import type { SendMail } from '../services/notifications.js';
import type { SendSms } from '../services/sms.js';
import type { Storage } from '../services/storage.js';

/**
 * WHAT:  Bundle of dependencies every router receives: config, sendMail and storage.
 * WHY:   Explicit dependency injection; tests can pass fakes (stub mailer, stub Cloudinary).
 * WHERE: createApp() passes it to every *Routes(context) factory.
 */
export interface Context { config: Config; sendMail: SendMail; storage: Storage; sendSms?: SendSms }

declare global {
  namespace Express {
    interface Request { accountId?: string }
  }
}

/**
 * WHAT:  Express middleware that verifies the Bearer JWT for a role (organization or admin) and stores the account id on req.accountId.
 * WHY:   Organization tokens must never open admin routes and vice versa; the account is re-checked in the DB so logout/deactivation apply instantly.
 * WHERE: routes/events.ts, routes/organization.ts, routes/admin.ts, routes/auth.ts.
 */
export const requireRole = (config: Config, role: Role): RequestHandler => async (req, _res, next) => {
  req.accountId = await authenticate(config.jwtSecret, role, req.headers.authorization);
  next();
};

/** The signed-in id, taken only from the verified token. */
/**
 * WHAT:  Returns the signed-in account id taken from the verified token.
 * WHY:   Ownership must come from the token, never from the request body, so users cannot touch other organizations' data.
 * WHERE: Every owner-scoped handler: events.listEvents(me(req)).
 */
export const me = (req: Request) => req.accountId!;
/**
 * WHAT:  Reads a route parameter as a string.
 * WHY:   Express 5 types params as string | string[]; this keeps handlers simple and safe.
 * WHERE: routes/*.ts
 */
export const param = (req: Request, name: string) => String(req.params[name]);

/**
 * WHAT:  Creates a rate-limit middleware (limit requests per 15 minutes) or a no-op when RATE_LIMIT=off.
 * WHY:   Protects login, signup, uploads, registrations and the contact form from brute force and spam.
 * WHERE: routes/auth.ts, routes/organization.ts (uploads), routes/public.ts.
 */
export const limiter = (config: Config, limit: number): RequestHandler =>
  config.rateLimit
    ? rateLimit({
        windowMs: 15 * 60_000, limit, standardHeaders: 'draft-8', legacyHeaders: false,
        message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, try again later' } },
      })
    : (_req, _res, next) => next();
