/**
 * FILE: EventReport model: a visitor's report about a public event, reviewed by platform admins.
 * Replaces storing reports as contact messages so that counts, moderation status and review history are real data.
 */
import { Schema, model } from 'mongoose';

/**
 * WHAT:  Allowed report states: pending, reviewing, dismissed, action_taken.
 * WHY:   Single source of truth for the schema enum and the services.
 * WHERE: models/eventReport.ts, services/reports.ts, services/eventTools.ts
 */
export const REPORT_STATUSES = ['pending', 'reviewing', 'dismissed', 'action_taken'] as const;
/**
 * WHAT:  Allowed report reasons: spam, inappropriate, misleading, fraud, other.
 * WHY:   Visitors pick a category when reporting an event.
 * WHERE: models/eventReport.ts schema enum
 */
export const REPORT_CATEGORIES = ['spam', 'inappropriate', 'misleading', 'fraud', 'other'] as const;
/**
 * WHAT:  States that still need an admin decision (pending, reviewing).
 * WHY:   Counts and the 'open' filter use the same definition.
 * WHERE: services/reports.ts, services/eventTools.ts
 */
export const OPEN_REPORT_STATUSES: readonly string[] = ['pending', 'reviewing'];

const schema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, immutable: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
    reporterEmail: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    category: { type: String, enum: REPORT_CATEGORIES, default: 'other' },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: REPORT_STATUSES, default: 'pending' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'PlatformAdmin' },
    reviewedAt: Date,
    reviewNote: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);
schema.index({ eventId: 1, status: 1 });
schema.index({ status: 1, createdAt: -1 });

/**
 * WHAT:  Mongoose model for visitor reports about an event.
 * WHY:   Feeds the admin reports panel and per-event report counts.
 * WHERE: routes/public.ts (create), services/reports.ts, services/eventTools.ts
 */
export const EventReport = model('EventReport', schema);
