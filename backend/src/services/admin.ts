/**
 * FILE: Platform-admin actions (take down/restore events, activate/deactivate organizations), all written to the audit log.
 */
import mongoose from 'mongoose';
import { AuditLog, Event, Organization } from '../models/index.js';
import { AppError } from '../errors.js';
import { assertId } from './util.js';

// `adminId` must come from a verified platform-admin session.

/**
 * WHAT:  Applies a change and writes an AuditLog entry in one transaction.
 * WHY:   Every moderation action is traceable (who, what, why).
 * WHERE: takeDownEvent and the other exports below.
 */
async function act(
  model: typeof Event | typeof Organization, change: object,
  action: 'event.take_down' | 'event.restore' | 'organization.deactivate' | 'organization.activate', adminId: string, targetId: string, reason: string,
) {
  assertId(adminId, 'Admin');
  assertId(targetId, 'Target');
  await mongoose.connection.transaction(async (session) => {
    const result = await (model as mongoose.Model<any>).updateOne({ _id: targetId }, change, { session });
    if (!result.matchedCount) throw new AppError('NOT_FOUND', 'Target not found');
    await AuditLog.create([{ adminId, action, targetId, reason }], { session });
  });
}

/**
 * WHAT:  Sets an event to taken_down.
 * WHY:   Organizers cannot re-publish it.
 * WHERE: POST /admin/events/:id/takedown.
 */
export const takeDownEvent = (adminId: string, eventId: string, reason: string) =>
  act(Event, { publicationStatus: 'taken_down' }, 'event.take_down', adminId, eventId, reason);

/**
 * WHAT:  Deactivates an organization.
 * WHY:   Blocks login and hides its events.
 * WHERE: PATCH /admin/organizations/:id/status.
 */
export const deactivateOrganization = (adminId: string, orgId: string, reason: string) =>
  act(Organization, { status: 'deactivated' }, 'organization.deactivate', adminId, orgId, reason);

/**
 * WHAT:  Re-activates an organization.
 * WHY:   Reverse of deactivation.
 * WHERE: Same route.
 */
export const activateOrganization = (adminId: string, orgId: string, reason: string) =>
  act(Organization, { status: 'active' }, 'organization.activate', adminId, orgId, reason);

/**
 * WHAT:  Moves a taken-down event to unpublished.
 * WHY:   Lets the organizer republish after review.
 * WHERE: POST /admin/events/:id/restore.
 */
export const restoreEvent = (adminId: string, eventId: string, reason: string) =>
  act(Event, { publicationStatus: 'unpublished' }, 'event.restore', adminId, eventId, reason);
