/**
 * FILE: Tiny shared helpers for services.
 */
import { isValidObjectId } from 'mongoose';
import { AppError } from '../errors.js';

/**
 * WHAT:  Throws NOT_FOUND when a value is not a valid MongoDB ObjectId.
 * WHY:   Malformed ids must answer 404, not crash with a CastError.
 * WHERE: services/events.ts, registrations.ts, admin.ts.
 */
export function assertId(id: unknown, what: string): asserts id is string {
  if (!id || !isValidObjectId(id)) throw new AppError('NOT_FOUND', `${what} not found`);
}

/** Copies only allowed keys, so a request body cannot set ownership, counters or status. */
/**
 * WHAT:  Copies only whitelisted keys from an object.
 * WHY:   Mass-assignment protection: a request body can never set ownership, counters or status.
 * WHERE: Every create/update service.
 */
export function pick(source: object, keys: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(Object.entries(source).filter(([k, v]) => keys.includes(k) && v !== undefined));
}
