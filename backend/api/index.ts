/**
 * FILE: Vercel serverless entry. vercel.json rewrites every request to this function.
 * It boots the app once per warm instance and reuses the DB connection between requests.
 */
// Vercel serverless entry. Every request lands here (see vercel.json rewrites).
import type { IncomingMessage, ServerResponse } from 'node:http';
import mongoose from 'mongoose';
import { loadConfig } from '../src/config.js';
import { connect, ensureIndexes } from '../src/db.js';
import { createApp } from '../src/app.js';
import { createMailer } from '../src/services/notifications.js';
import { createStorage } from '../src/services/storage.js';

type Handler = (req: IncomingMessage, res: ServerResponse) => void;

// Kept between requests while the instance is warm, so the database connection is reused.
let ready: Promise<Handler> | undefined;

/**
 * WHAT:  Loads config, connects to MongoDB, ensures indexes and creates the Express app.
 * WHY:   Serverless instances start cold; doing this lazily keeps the first request correct and later ones fast.
 * WHERE: handler() below, once per cold start.
 */
async function boot(): Promise<Handler> {
  const config = loadConfig();
  mongoose.set('autoIndex', false); // indexes are ensured once below instead of on every model load
  await connect();
  if (config.autoIndex) await ensureIndexes();
  return createApp({ config, sendMail: createMailer(config.smtpUrl), storage: createStorage(config) }) as Handler;
}

/**
 * WHAT:  Vercel request handler: waits for boot, answers 503 if start-up failed, otherwise delegates to Express.
 * WHY:   Prevents a failed boot from being cached forever (ready is reset so the next request retries).
 * WHERE: Every request on Vercel.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  ready ??= boot().catch((error) => {
    ready = undefined; // try again on the next request
    console.error('Startup failed:', (error as Error).message);
    throw error;
  });
  let app: Handler;
  try {
    app = await ready;
  } catch {
    res.statusCode = 503;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'Service temporarily unavailable' } }));
    return;
  }
  await new Promise<void>((resolve) => {
    res.once('close', resolve);
    app(req, res);
  });
}
