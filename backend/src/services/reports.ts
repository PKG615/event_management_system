/**
 * FILE: Event reports and their moderation (visitor reports an event, platform admin reviews, dismisses or takes it down).
 */
import mongoose, { trusted } from 'mongoose';
import { AuditLog, Event, EventReport, Organization, OPEN_REPORT_STATUSES } from '../models/index.js';
import { AppError } from '../errors.js';
import { assertId } from './util.js';
import { takeDownEvent } from './admin.js';

/**
 * WHAT:  Stores a visitor's report for a published event; the same e-mail cannot file a second open report for one event.
 * WHY:   Admin counters and the moderation queue must be built from real data, and repeated clicks must not inflate counts.
 * WHERE: POST /public/events/:slug/report.
 */
export async function createReport(slug: string, input: { reporterEmail: string; reason: string; category?: string }) {
  const event = await Event.findOne({ slug, publicationStatus: 'published', deletedAt: null }).select('_id organizationId').lean();
  if (!event) throw new AppError('NOT_FOUND', 'Event not found');
  const open = await EventReport.exists({ eventId: event._id, reporterEmail: input.reporterEmail.toLowerCase(), status: trusted({ $in: [...OPEN_REPORT_STATUSES] }) as any });
  if (open) return { duplicate: true };
  await EventReport.create({ eventId: event._id, organizationId: event.organizationId, reporterEmail: input.reporterEmail, reason: input.reason, category: (input.category ?? 'other') as any });
  return { duplicate: false };
}

/**
 * WHAT:  Paged list of reports (newest first) with event and organization details, filterable by status.
 * WHY:   The admin moderation queue.
 * WHERE: GET /admin/reports.
 */
export async function listReports(status: string | undefined, page: number, limit: number) {
  const filter: Record<string, unknown> = status && status !== 'all' ? { status } : {};
  const [rows, total, pending] = await Promise.all([
    EventReport.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    EventReport.countDocuments(filter),
    EventReport.countDocuments({ status: trusted({ $in: [...OPEN_REPORT_STATUSES] }) as any }),
  ]);
  const events = await Event.find({ _id: trusted({ $in: rows.map((r) => r.eventId) }) }).select('name slug publicationStatus').lean();
  const orgs = await Organization.find({ _id: trusted({ $in: rows.map((r) => r.organizationId) }) }).select('name').lean();
  const eventById = new Map(events.map((e) => [String(e._id), e]));
  const orgById = new Map(orgs.map((o) => [String(o._id), o]));
  return {
    reports: rows.map((r) => ({
      id: String(r._id), eventId: String(r.eventId), eventName: eventById.get(String(r.eventId))?.name ?? 'Deleted event',
      eventSlug: eventById.get(String(r.eventId))?.slug ?? '', eventStatus: eventById.get(String(r.eventId))?.publicationStatus ?? 'unknown',
      organizationName: orgById.get(String(r.organizationId))?.name ?? '', category: r.category, reason: r.reason,
      reporterEmail: r.reporterEmail, status: r.status, createdAt: r.createdAt, reviewedAt: r.reviewedAt ?? null, reviewNote: r.reviewNote ?? '',
    })),
    total, page, limit, pending,
  };
}

/**
 * WHAT:  Marks a report as reviewing or dismissed, records who did it, and writes an audit entry.
 * WHY:   Report status and review information are part of the moderation history.
 * WHERE: PATCH /admin/reports/:id.
 */
export async function reviewReport(adminId: string, reportId: string, status: 'reviewing' | 'dismissed', note?: string) {
  assertId(reportId, 'Report');
  const report = await EventReport.findOneAndUpdate(
    { _id: reportId }, { status, reviewedBy: adminId, reviewedAt: new Date(), reviewNote: note }, { returnDocument: 'after' },
  );
  if (!report) throw new AppError('NOT_FOUND', 'Report not found');
  await AuditLog.create({ adminId, action: status === 'dismissed' ? 'report.dismiss' : 'report.review', targetId: report._id, reason: note || status });
}

/**
 * WHAT:  Takes the reported event down and marks every open report of that event as "action_taken".
 * WHY:   One click resolves the whole moderation case and keeps counts consistent.
 * WHERE: POST /admin/reports/:id/takedown and POST /admin/events/:id/takedown.
 */
export async function takeDownReportedEvent(adminId: string, eventId: string, reason: string) {
  await takeDownEvent(adminId, eventId, reason);
  await resolveOpenReports(adminId, eventId, reason);
}

/**
 * WHAT:  Marks every open report of one event as action_taken with the admin and note.
 * WHY:   One take-down closes all duplicate reports.
 * WHERE: takeDownReportedEvent() in this file
 */
export async function resolveOpenReports(adminId: string, eventId: string, note: string) {
  assertId(eventId, 'Event');
  await EventReport.updateMany(
    { eventId, status: trusted({ $in: [...OPEN_REPORT_STATUSES] }) as any },
    { status: 'action_taken', reviewedBy: adminId, reviewedAt: new Date(), reviewNote: note },
  );
}

/** The event a report refers to (used by the report take-down route). */
export async function reportEventId(reportId: string) {
  assertId(reportId, 'Report');
  const report = await EventReport.findById(reportId).select('eventId').lean();
  if (!report) throw new AppError('NOT_FOUND', 'Report not found');
  return String(report.eventId);
}

void mongoose;
