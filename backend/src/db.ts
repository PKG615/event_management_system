/**
 * FILE: MongoDB connection helpers (Mongoose).
 * Used by: server.ts, api/index.ts, scripts/*.ts and tests.
 */
import mongoose from 'mongoose';

/**
 * WHAT:  Opens the Mongoose connection and turns on sanitizeFilter.
 * WHY:   sanitizeFilter blocks NoSQL-injection (a client sending {"$ne": null}). Trusted operators must be wrapped with mongoose.trusted().
 * WHERE: Called once at boot by server.ts and api/index.ts.
 */
export async function connect(uri = process.env.MONGODB_URI) {
  if (!uri) throw new Error('MONGODB_URI is not set');
  // Wraps operator objects such as { $ne: null } in query filters, blocking NoSQL injection.
  mongoose.set('sanitizeFilter', true);
  // Small pool: serverless runs many instances, each with its own connections.
  await mongoose.connect(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
  return mongoose.connection;
}

/** Creates collections and indexes. Additive only: never drops anything. */
/**
 * WHAT:  Creates every collection and index defined by the models.
 * WHY:   Unique indexes (slug, email, registration code) are what enforce uniqueness, so they must exist before traffic arrives.
 * WHERE: api/index.ts on cold start, scripts/sync-indexes.ts (npm run db:indexes).
 */
export async function ensureIndexes() {
  for (const model of Object.values(mongoose.models)) {
    await model.createCollection();
    await model.createIndexes();
  }
}

/**
 * WHAT:  Closes the Mongoose connection.
 * WHY:   Clean shutdown so the process can exit and tests do not hang.
 * WHERE: server.ts (SIGINT/SIGTERM), scripts, tests.
 */
export const disconnect = () => mongoose.disconnect();
