/**
 * FILE: Registration engine: seat reservation without overbooking, cancellation, filtering and listing.
 */
import { randomBytes } from 'node:crypto';
import mongoose, { isValidObjectId, trusted } from 'mongoose';
import { Event, Organization, Registration, RegistrationForm, TicketCategory } from '../models/index.js';
import { AppError } from '../errors.js';
import { buildAnswers, type FileValue } from './answers.js';
import { verifyFileAnswers } from './uploads.js';
import { getOwnedEvent } from './events.js';
import { assertId } from './util.js';

/**
 * WHAT:  Data needed to register one participant.
 * WHY:   Built from the validated public request.
 * WHERE: register().
 */
export interface RegisterInput {
  eventId: string;
  ticketCategoryId: string;
  name: string;
  email: string;
  phone?: string;
  answers?: Record<string, unknown>;
  /** Set by register(): file answers already checked against the Upload records. */
  files?: Record<string, FileValue>;
}

/**
 * Takes one seat from the event and the ticket category and stores the registration,
 * all in one transaction: either everything happens or nothing does.
 */
/** Direct callers pass name/email/phone separately; they fill the default form's name/email/phone fields when the form has them. */
function answersFor(form: { fields: { fieldKey: string }[] }, input: RegisterInput): Record<string, unknown> {
  const keys = new Set(form.fields.map((f) => f.fieldKey));
  const direct: Record<string, unknown> = {};
  for (const key of ['name', 'email', 'phone'] as const) if (keys.has(key) && input[key]) direct[key] = input[key];
  return { ...direct, ...(input.answers ?? {}) };
}

/**
 * WHAT:  Registers a participant; uses a transaction and falls back to atomic counters on standalone MongoDB.
 * WHY:   Local MongoDB often has no transactions; the fallback keeps registration working there.
 * WHERE: POST /public/events/:slug/registrations.
 */
export async function register(input: RegisterInput) {
  assertId(input.eventId, 'Event');
  const formDoc = await RegistrationForm.findOne({ eventId: input.eventId }).lean();
  if (formDoc?.fields.some((f) => f.fieldType === 'file_upload')) {
    input = { ...input, files: await verifyFileAnswers(input.eventId, formDoc.fields as any, input.answers ?? {}) };
  }
  if (!isValidObjectId(input.ticketCategoryId)) throw new AppError('INVALID_TICKET', 'Unknown ticket category for this event');

  try {
    return await run(input);
  } catch (e: any) {
    // Local MongoDB installations are often standalone servers without transaction support.
    // Use conditional atomic counters plus compensating updates in that environment.
    if (e?.code === 20 || e?.code === 303 || /transaction numbers are only allowed|does not support transactions/i.test(e?.message ?? '')) {
      return runWithoutTransaction(input);
    }
    if (e?.code === 11000) throw new AppError('CONFLICT', 'This email is already registered for the event');
    throw e;
  }
}

/**
 * WHAT:  Transactional path: take a seat on event and ticket, then create the registration.
 * WHY:   All-or-nothing.
 * WHERE: register().
 */
async function run(input: RegisterInput) {
  return mongoose.connection.transaction(async (session) => {
    const now = new Date();
    const today = new Date(now.toISOString().slice(0, 10));

    // Conditional increment: matches only while a seat is free.
    const event = await Event.findOneAndUpdate(
      {
        _id: input.eventId, publicationStatus: 'published', registrationStatus: 'open', deletedAt: null, cancelledAt: null, eventDate: trusted({ $gte: today }),
        $expr: trusted({ $lt: ['$registeredCount', '$maxRegistrations'] }),
      },
      { $inc: { registeredCount: 1 } },
      { session, returnDocument: 'after' },
    );
    if (!event) {
      const found = await Event.findById(input.eventId).session(session);
      if (!found || found.deletedAt || found.publicationStatus !== 'published') {
        throw new AppError('NOT_FOUND', 'Event not found');
      }
      if (found.registrationStatus !== 'open' || found.cancelledAt || found.eventDate < today) throw new AppError('CLOSED', 'Registration is closed');
      throw new AppError('SOLD_OUT', 'This event is full');
    }
    if (!(await Organization.exists({ _id: event.organizationId, status: 'active' }).session(session))) {
      throw new AppError('CLOSED', 'Registration is closed');
    }

    // eventId in the filter guarantees the category belongs to this event.
    const ticket = await TicketCategory.findOneAndUpdate(
      {
        _id: input.ticketCategoryId, eventId: event._id,
        registrationStartAt: trusted({ $lte: now }), registrationEndAt: trusted({ $gte: now }),
        $expr: trusted({ $lt: ['$registeredCount', '$quantity'] }),
      },
      { $inc: { registeredCount: 1 } },
      { session, returnDocument: 'after' },
    );
    if (!ticket) {
      const found = await TicketCategory.findOne({ _id: input.ticketCategoryId, eventId: event._id }).session(session);
      if (!found) throw new AppError('INVALID_TICKET', 'Unknown ticket category for this event');
      if (found.registrationStartAt > now || found.registrationEndAt < now) {
        throw new AppError('CLOSED', 'This ticket category is not on sale');
      }
      throw new AppError('SOLD_OUT', 'This ticket category is sold out');
    }

    const form = await RegistrationForm.findOne({ eventId: event._id }).session(session).orFail();
    const [registration] = await Registration.create([{
      registrationCode: `REG-${randomBytes(8).toString('hex').toUpperCase()}`,
      eventId: event._id,
      ticketCategoryId: ticket._id,
      participantName: input.name,
      participantEmail: input.email,
      participantPhone: input.phone || undefined,
      formVersion: form.version,
      answers: buildAnswers(form, answersFor(form, input), input.files),
      registeredAt: now,
    }], { session });
    return registration;
  });
}

/** Standalone-Mongo fallback. Each capacity update is atomic and compensated on later failure. */
/**
 * WHAT:  Fallback path with conditional $inc and compensating decrements.
 * WHY:   Same guarantees without transactions.
 * WHERE: register().
 */
async function runWithoutTransaction(input: RegisterInput) {
  const now = new Date();
  const today = new Date(now.toISOString().slice(0, 10));
  const event = await Event.findOneAndUpdate({
    _id: input.eventId, publicationStatus: 'published', registrationStatus: 'open', deletedAt: null, cancelledAt: null,
    eventDate: trusted({ $gte: today }), $expr: trusted({ $lt: ['$registeredCount', '$maxRegistrations'] }),
  }, { $inc: { registeredCount: 1 } }, { returnDocument: 'after' });
  if (!event) throw new AppError('CLOSED', 'This event is not accepting registrations or has reached capacity');
  let ticket: any;
  try {
    if (!(await Organization.exists({ _id: event.organizationId, status: 'active' }))) throw new AppError('CLOSED', 'Registration is closed');
    ticket = await TicketCategory.findOneAndUpdate({
      _id: input.ticketCategoryId, eventId: event._id,
      registrationStartAt: trusted({ $lte: now }), registrationEndAt: trusted({ $gte: now }),
      $expr: trusted({ $lt: ['$registeredCount', '$quantity'] }),
    }, { $inc: { registeredCount: 1 } }, { returnDocument: 'after' });
    if (!ticket) throw new AppError('SOLD_OUT', 'This ticket category is unavailable or sold out');
    const form = await RegistrationForm.findOne({ eventId: event._id }).orFail();
    const [registration] = await Registration.create([{
      registrationCode: `REG-${randomBytes(8).toString('hex').toUpperCase()}`,
      eventId: event._id, ticketCategoryId: ticket._id,
      participantName: input.name, participantEmail: input.email, participantPhone: input.phone || undefined,
      formVersion: form.version, answers: buildAnswers(form, answersFor(form, input), input.files), registeredAt: now,
    }]);
    return registration;
  } catch (error) {
    if (ticket) await TicketCategory.updateOne({ _id: ticket._id, registeredCount: trusted({ $gt: 0 }) }, { $inc: { registeredCount: -1 } });
    await Event.updateOne({ _id: event._id, registeredCount: trusted({ $gt: 0 }) }, { $inc: { registeredCount: -1 } });
    if ((error as any)?.code === 11000) throw new AppError('CONFLICT', 'This email is already registered for the event');
    throw error;
  }
}

/** Cancels once and returns the seat. The record itself is kept. */
/**
 * WHAT:  Cancels once and returns the seat to event and ticket.
 * WHY:   Counters stay correct.
 * WHERE: POST participants/:id/cancel.
 */
export async function cancelRegistration(orgId: string, eventId: string, registrationId: string) {
  assertId(registrationId, 'Registration');
  await mongoose.connection.transaction(async (session) => {
    const event = await getOwnedEvent(orgId, eventId, session);
    const reg = await Registration.findOneAndUpdate(
      { _id: registrationId, eventId: event._id, status: 'confirmed' },
      { status: 'cancelled' }, { session });
    if (!reg) throw new AppError('NOT_FOUND', 'Active registration not found');
    await Event.updateOne({ _id: event._id }, { $inc: { registeredCount: -1 } }, { session });
    await TicketCategory.updateOne({ _id: reg.ticketCategoryId }, { $inc: { registeredCount: -1 } }, { session });
  });
}

export type Filters = { search?: string; ticketCategoryId?: string; status?: 'confirmed' | 'cancelled'; from?: Date; to?: Date };

/** Used by both the participant list and the CSV export, so they always agree. */
/**
 * WHAT:  Builds the Mongo filter for search/ticket/status/date range.
 * WHY:   List and CSV export use the same filter so they always agree.
 * WHERE: listRegistrations, exportCsv.
 */
export function buildFilter(eventId: unknown, { search, ticketCategoryId, status, from, to }: Filters) {
  const filter: Record<string, unknown> = { eventId };
  if (ticketCategoryId) {
    assertId(ticketCategoryId, 'Ticket category');
    filter.ticketCategoryId = ticketCategoryId;
  }
  if (status) filter.status = status;
  if (from || to) filter.registeredAt = trusted({ ...(from && { $gte: from }), ...(to && { $lte: to }) });
  if (typeof search === 'string' && search.trim()) {
    const rx = new RegExp(search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = ['participantName', 'participantEmail', 'participantPhone', 'registrationCode']
      .map((key) => ({ [key]: trusted({ $regex: rx }) }));
  }
  return filter;
}

/**
 * WHAT:  Paged participant list for an owned event.
 * WHY:   Participant table.
 * WHERE: GET participants.
 */
export async function listRegistrations(
  orgId: string, eventId: string,
  { search, ticketCategoryId, status, from, to, page = 1, limit = 25 }: {
    search?: string; ticketCategoryId?: string; status?: 'confirmed' | 'cancelled'; from?: Date; to?: Date;
    page?: number; limit?: number;
  } = {},
) {
  const event = await getOwnedEvent(orgId, eventId);
  const filter = buildFilter(event._id, { search, ticketCategoryId, status, from, to });
  const size = Math.min(Math.max(Math.trunc(limit) || 25, 1), 100);
  const current = Math.max(Math.trunc(page) || 1, 1);
  const [items, total] = await Promise.all([
    Registration.find(filter).sort({ registeredAt: -1 }).skip((current - 1) * size).limit(size).lean(),
    Registration.countDocuments(filter),
  ]);
  return { items, total, page: current, limit: size };
}

/**
 * WHAT:  One registration of an owned event.
 * WHY:   Detail drawer.
 * WHERE: GET participants/:id.
 */
export async function getRegistration(orgId: string, eventId: string, registrationId: string) {
  assertId(registrationId, 'Registration');
  const event = await getOwnedEvent(orgId, eventId);
  const registration = await Registration.findOne({ _id: registrationId, eventId: event._id }).lean();
  if (!registration) throw new AppError('NOT_FOUND', 'Registration not found');
  return registration;
}
