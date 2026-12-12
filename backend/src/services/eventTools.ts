/**
 * FILE: Capacity, analytics, form validation, public confirmation and admin overview queries.
 */
import mongoose, { trusted } from 'mongoose';
import QRCode from 'qrcode';
import { AuditLog, Event, EventReport, OPEN_REPORT_STATUSES, Organization, Registration, RegistrationForm, TicketCategory } from '../models/index.js';
import { AppError } from '../errors.js';
import { getOwnedEvent } from './events.js';
import { pick } from './util.js';

/** Event maximum, and optionally one registration window applied to every ticket category. */
/**
 * WHAT:  Changes the event maximum and/or the registration window of all tickets in one transaction.
 * WHY:   Capacity can never drop below confirmed registrations.
 * WHERE: PUT capacity.
 */
export async function setCapacity(
  orgId: string, eventId: string,
  input: { maxRegistrations?: number; registrationStartAt?: Date; registrationEndAt?: Date },
) {
  return mongoose.connection.transaction(async (session) => {
    const event = await getOwnedEvent(orgId, eventId, session);
    if (input.maxRegistrations !== undefined) {
      if (input.maxRegistrations < event.registeredCount) {
        throw new AppError('CONFLICT', `Capacity cannot be below the ${event.registeredCount} existing registrations`);
      }
      event.maxRegistrations = input.maxRegistrations;
      await event.save({ session });
    }
    const window = pick(input, ['registrationStartAt', 'registrationEndAt']);
    if (Object.keys(window).length) {
      for (const ticket of await TicketCategory.find({ eventId: event._id }).session(session)) {
        ticket.set(window);
        await ticket.save({ session }); // checks end is after start
      }
    }
    return event;
  });
}

/**
 * WHAT:  Counts registrations per day and per ticket, plus seats remaining.
 * WHY:   Organizer analytics.
 * WHERE: GET analytics.
 */
export async function eventAnalytics(orgId: string, eventId: string) {
  const event = await getOwnedEvent(orgId, eventId);
  const tickets = await TicketCategory.find({ eventId: event._id }).lean();
  const perDay = await Registration.aggregate([
    { $match: { eventId: event._id, status: 'confirmed' } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$registeredAt' } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  return {
    overTime: perDay.map((d) => ({ date: d._id as string, count: d.count as number })), // UTC days
    totalRegistrations: event.registeredCount,
    maxRegistrations: event.maxRegistrations,
    seatsRemaining: Math.max(event.maxRegistrations - event.registeredCount, 0),
    categories: tickets.map((t) => ({
      id: String(t._id), name: t.name, quantity: t.quantity, registered: t.registeredCount,
      remaining: Math.max(t.quantity - t.registeredCount, 0),
    })),
  };
}

/** Runs the model rules on a form without saving it. */
/**
 * WHAT:  Runs the registration-form model rules without saving.
 * WHY:   Dry-run validation.
 * WHERE: POST registration-form/validate.
 */
export async function validateForm(fields: object[]) {
  await new RegistrationForm({ eventId: new mongoose.Types.ObjectId(), fields }).validate();
  return { valid: true };
}

/**
 * WHAT:  Masks an e-mail (a***@x.com).
 * WHY:   The public confirmation page must not leak the full address.
 * WHERE: getConfirmation.
 */
const maskEmail = (e: string) => e.replace(/^(.).*(@.*)$/, '$1***$2');

/** Safe confirmation details only: no answers, no phone, masked email. */
/**
 * WHAT:  Returns safe registration details for the success page.
 * WHY:   No phone, answers or full e-mail are exposed publicly.
 * WHERE: GET /public/registrations/:code.
 */
export async function getConfirmation(code: string, appUrl = 'http://localhost:4200') {
  if (typeof code !== 'string' || !/^REG-[A-F0-9]{16}$/.test(code)) throw new AppError('NOT_FOUND', 'Registration not found');
  const reg = await Registration.findOne({ registrationCode: code }).lean();
  const event = reg && (await Event.findOne({ _id: reg.eventId, deletedAt: null }).lean());
  if (!reg || !event) throw new AppError('NOT_FOUND', 'Registration not found');
  const ticket = await TicketCategory.findById(reg.ticketCategoryId).lean();
  const organization = await Organization.findById(event.organizationId).select('name').lean();
  return {
    registrationCode: reg.registrationCode, status: reg.status, participantName: reg.participantName,
    participantEmail: maskEmail(reg.participantEmail), ticketCategoryName: ticket?.name ?? '', registeredAt: reg.registeredAt,
    eventName: event.name, eventSlug: event.slug, eventDate: event.eventDate, startTime: event.startTime,
    endTime: event.endTime, venueOrLocation: event.venueOrLocation, mode: event.mode,
    organizationName: organization?.name ?? '', emailDeliveryStatus: reg.confirmation?.status ?? 'pending',
    ticketUrl: ticketUrl(appUrl, reg.registrationCode),
    qrCodeDataUrl: await qrFor(ticketUrl(appUrl, reg.registrationCode)),
    answers: (reg.answers ?? []).map((a: any) => ({ ...a, value: a.value?.url ?? a.value })),
  };
}

/** Link encoded in the ticket QR. A plain "EF:<code>" text is not recognised by phone cameras; a full https link opens the ticket page. */
export const ticketUrl = (appUrl: string, code: string) => `${appUrl.replace(/\/+$/, '')}/ticket/${code}`;

/**
 * WHAT:  Renders the QR code image (PNG data URL) for the ticket link.
 * WHY:   The confirmation page and the downloadable ticket show it so phones and organizers can scan attendees at the door.
 *        Larger quiet zone (margin 4) and size make it scan reliably from screens and paper.
 * WHERE: getConfirmation().
 */
async function qrFor(text: string) {
  return QRCode.toDataURL(text, { margin: 4, width: 512, errorCorrectionLevel: 'M' });
}

/** Accepts a bare code, the old "EF:<code>" text or the scanned ticket link, and returns the registration code. */
const parseCode = (raw: string) => {
  const found = String(raw ?? '').trim().match(/REG-[A-F0-9]{16}/i);
  return found ? found[0].toUpperCase() : null;
};

/**
 * WHAT:  Organizer check-in: looks the scanned code up in the database for one of the organizer's own events.
 * WHY:   A QR image alone proves nothing; this verifies the registration exists, belongs to this event and is not cancelled.
 * WHERE: POST /events/:eventId/verify-ticket (event-manage.ts "Verify ticket").
 */
export async function verifyTicket(orgId: string, eventId: string, rawCode: string) {
  const event = await getOwnedEvent(orgId, eventId);
  const code = parseCode(rawCode);
  const reg = code ? await Registration.findOne({ registrationCode: code, eventId: event._id }).lean() : null;
  if (!reg) return { valid: false, reason: 'No registration with this code exists for this event' };
  const ticket = await TicketCategory.findById(reg.ticketCategoryId).select('name').lean();
  const valid = reg.status === 'confirmed' && !event.cancelledAt;
  return {
    valid, reason: valid ? undefined : reg.status === 'cancelled' ? 'This registration was cancelled' : 'This event was cancelled',
    registrationCode: reg.registrationCode, participantName: reg.participantName, participantEmail: reg.participantEmail,
    ticketCategoryName: ticket?.name ?? '', status: reg.status, registeredAt: reg.registeredAt, eventName: event.name,
  };
}

/**
 * WHAT:  Public ticket check that exposes no personal data (valid yes/no, event, ticket type).
 * WHY:   Lets anyone with the code confirm a ticket is real without learning who owns it.
 * WHERE: GET /public/registrations/:code/verify.
 */
export async function publicVerify(rawCode: string) {
  const code = parseCode(rawCode);
  const reg = code ? await Registration.findOne({ registrationCode: code }).lean() : null;
  const event = reg && (await Event.findOne({ _id: reg.eventId, deletedAt: null }).select('name cancelledAt').lean());
  if (!reg || !event) return { valid: false };
  const ticket = await TicketCategory.findById(reg.ticketCategoryId).select('name').lean();
  return { valid: reg.status === 'confirmed' && !event.cancelledAt, status: reg.status, eventName: event.name, ticketCategoryName: ticket?.name ?? '' };
}

// ---- platform admin ----
/**
 * WHAT:  Platform-wide counters.
 * WHY:   Admin cards.
 * WHERE: GET /admin/overview.
 */
export async function adminOverview() {
  const [organizations, activeOrganizations, events, takenDown, seats, reported, pendingReports] = await Promise.all([
    Organization.estimatedDocumentCount(),
    Organization.countDocuments({ status: 'active' }),
    Event.countDocuments({ deletedAt: null }),
    Event.countDocuments({ publicationStatus: 'taken_down' }),
    Event.aggregate([{ $group: { _id: null, total: { $sum: '$registeredCount' } } }]),
    EventReport.distinct('eventId', { status: trusted({ $in: [...OPEN_REPORT_STATUSES] }) as any }),
    EventReport.countDocuments({ status: trusted({ $in: [...OPEN_REPORT_STATUSES] }) as any }),
  ]);
  return { organizations, totalOrganizations: organizations, activeOrganizations, events, totalEvents: events, publishedEvents: await Event.countDocuments({ publicationStatus: 'published', deletedAt: null }), takenDownEvents: takenDown, reportedEventsCount: reported.length, pendingReports, totalRegistrations: seats[0]?.total ?? 0 };
}

/**
 * WHAT:  Overview plus the 10 busiest events.
 * WHY:   Admin reporting.
 * WHERE: GET /admin/analytics/registrations.
 */
export async function adminRegistrationTotals() {
  const byEvent = await Event.find({ registeredCount: trusted({ $gt: 0 }) }).sort({ registeredCount: -1 }).limit(10)
    .select('name slug registeredCount').lean();
  return { ...(await adminOverview()), topEvents: byEvent };
}

/**
 * WHAT:  Paged list of all events with owner name and status.
 * WHY:   Admin moderation table.
 * WHERE: GET /admin/events.
 */
export async function adminListEvents(page: number, limit: number) {
  const [events, total] = await Promise.all([
    Event.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Event.estimatedDocumentCount(),
  ]);
  const owners = await Organization.find({ _id: trusted({ $in: events.map((e) => e.organizationId) }) }).select('name email status').lean();
  const byId = new Map(owners.map((o) => [String(o._id), o]));
  const ids = events.map((e) => e._id);
  const reportRows = await EventReport.aggregate([
    { $match: { eventId: { $in: ids } } },
    { $group: { _id: '$eventId', total: { $sum: 1 }, open: { $sum: { $cond: [{ $in: ['$status', [...OPEN_REPORT_STATUSES]] }, 1, 0] } } } },
  ]);
  const reportsByEvent = new Map(reportRows.map((r) => [String(r._id), r]));
  const takedowns = await AuditLog.find({ targetId: trusted({ $in: ids }), action: 'event.take_down' }).sort({ createdAt: -1 }).lean();
  const reasonByEvent = new Map<string, string>();
  for (const t of takedowns) if (!reasonByEvent.has(String(t.targetId))) reasonByEvent.set(String(t.targetId), t.reason);
  return { items: events.map((e) => { const owner = byId.get(String(e.organizationId)); return { ...e, id: String(e._id), confirmedRegistrations: e.registeredCount, organizationName: owner?.name ?? 'Unknown organization', organizationStatus: owner?.status ?? 'deactivated', organization: owner ?? null, reportCount: reportsByEvent.get(String(e._id))?.total ?? 0, openReportCount: reportsByEvent.get(String(e._id))?.open ?? 0, takedownReason: reasonByEvent.get(String(e._id)) ?? null }; }), total, page, limit };
}
