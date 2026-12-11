/**
 * FILE: Event domain logic: create/update/status, tickets, landing page, registration form and the public/preview bundle.
 * Every function takes orgId from the verified session, never from the request body.
 */
import mongoose from 'mongoose';
import { Event, LandingPage, Organization, Registration, RegistrationForm, TicketCategory } from '../models/index.js';
import { AppError } from '../errors.js';
import { assertId, pick } from './util.js';
import { landingToUi, ticketDto } from './contract.js';

// `orgId` below must always come from the verified session/token, never from the request body.

/**
 * WHAT:  Whitelist of event fields an organization may change.
 * WHY:   Counters, status and ownership can never be set from a request.
 * WHERE: createEvent, updateEvent.
 */
const EDITABLE = [
  'name', 'description', 'category', 'eventDate', 'startTime', 'endTime', 'venueOrLocation', 'mode',
  'organizerDetails', 'contactInformation', 'bannerUrl', 'eventLogoUrl', 'galleryUrls', 'promoVideoUrl', 'maxRegistrations', 'slug',
] as const;

/**
 * WHAT:  Loads an event only if it belongs to the organization and is not deleted.
 * WHY:   Returns the same NOT_FOUND for "missing" and "someone else's" so ids cannot be probed.
 * WHERE: Nearly every function below and routes/events.ts.
 */
export async function getOwnedEvent(orgId: string, eventId: string, session?: mongoose.ClientSession) {
  assertId(orgId, 'Event');
  assertId(eventId, 'Event');
  const event = await Event.findOne({ _id: eventId, organizationId: orgId, deletedAt: null }).session(session ?? null);
  // Same answer for "missing" and "someone else's", so ids cannot be probed.
  if (!event) throw new AppError('NOT_FOUND', 'Event not found');
  return event;
}

/** Creates an event and its dependent documents; compensates if setup fails. */
/**
 * WHAT:  Creates the event plus its empty landing page and default registration form (name, email, phone); rolls back on failure.
 * WHY:   Every event must have a page and a form from the start.
 * WHERE: POST /events, POST /admin/events.
 */
export async function createEvent(orgId: string, input: Record<string, unknown> & { slug: string }) {
  assertId(orgId, 'Organization');
  if (!(await Organization.exists({ _id: orgId, status: 'active' }))) {
    throw new AppError('NOT_FOUND', 'Organization not found');
  }
  let event: any;
  try {
    event = await Event.create({ ...pick(input, EDITABLE), organizationId: orgId });
    await LandingPage.create({ eventId: event._id });
    await RegistrationForm.create({ eventId: event._id, fields: [
      { fieldKey: 'name', label: 'Full name', fieldType: 'short_text', isRequired: true, displayOrder: 0 },
      { fieldKey: 'email', label: 'Email address', fieldType: 'email', isRequired: true, displayOrder: 1 },
      { fieldKey: 'phone', label: 'Phone number', fieldType: 'phone', isRequired: false, displayOrder: 2 },
    ] });
    return event;
  } catch (e: any) {
    if (event?._id) {
      await Promise.allSettled([
        LandingPage.deleteOne({ eventId: event._id }),
        RegistrationForm.deleteOne({ eventId: event._id }),
        Event.deleteOne({ _id: event._id }),
      ]);
    }
    if (e?.code === 11000) throw new AppError('SLUG_CONFLICT', 'That event URL is already taken');
    throw e;
  }
}

/**
 * A new event needs at least one ticket category before it can be published. Organizers who just want the event live
 * get a General Admission category sized to the event capacity; it can be edited later on the tickets page.
 */
/**
 * WHAT:  Default ticket sale window: now until the end of the event day.
 * WHY:   A ticket needs dates; the UI does not ask for them.
 * WHERE: createDefaultTicket, createTicketCategory.
 */
function defaultWindow(event: { eventDate: Date }) {
  const now = new Date();
  let end = new Date(`${event.eventDate.toISOString().slice(0, 10)}T23:59:59.000Z`);
  if (end <= now) end = new Date(now.getTime() + 24 * 3_600_000);
  return { registrationStartAt: now, registrationEndAt: end };
}

/**
 * WHAT:  Creates a "General Admission" ticket sized to the event capacity.
 * WHY:   Allows "Publish immediately" to work in one step.
 * WHERE: POST /events with publish:true.
 */
export async function createDefaultTicket(event: { _id: mongoose.Types.ObjectId; eventDate: Date; maxRegistrations: number }) {
  return TicketCategory.create({ eventId: event._id, name: 'General Admission', quantity: event.maxRegistrations, ...defaultWindow(event) });
}

/**
 * WHAT:  Lists the organization's events, newest first.
 * WHY:   Events list page.
 * WHERE: GET /events.
 */
export async function listEvents(orgId: string) {
  assertId(orgId, 'Organization');
  return Event.find({ organizationId: orgId, deletedAt: null }).sort({ createdAt: -1 }).lean();
}

/**
 * WHAT:  Applies whitelisted changes; capacity cannot go below existing registrations.
 * WHY:   Protects confirmed registrations.
 * WHERE: PATCH /events/:id.
 */
export async function updateEvent(orgId: string, eventId: string, changes: Record<string, unknown>) {
  const event = await getOwnedEvent(orgId, eventId);
  event.set(pick(changes, EDITABLE));
  if (event.maxRegistrations < event.registeredCount) {
    throw new AppError('CONFLICT', `Capacity cannot be below the ${event.registeredCount} existing registrations`);
  }
  try {
    return await event.save();
  } catch (error: any) {
    if (error?.code === 11000) throw new AppError('SLUG_CONFLICT', 'That event URL is already taken');
    throw error;
  }
}

/**
 * WHAT:  Publishes/unpublishes/closes/reopens an event atomically.
 * WHY:   Publishing requires banner, a logo (event or organization) and at least one ticket; the filter also blocks races with admin takedowns.
 * WHERE: Publish buttons, POST /events with publish.
 */
export async function setStatus(
  orgId: string, eventId: string,
  changes: { publicationStatus?: 'draft' | 'published' | 'unpublished'; registrationStatus?: 'open' | 'closed' | 'ended' },
) {
  const event = await getOwnedEvent(orgId, eventId);
  const next = pick(changes, ['publicationStatus', 'registrationStatus']);
  if (next.publicationStatus === 'taken_down') throw new AppError('INVALID', 'Only an admin can take down an event');
  if (next.publicationStatus === 'published') {
    const organization = await Organization.findById(event.organizationId).select('logoUrl').lean();
    const missing = [
      !event.bannerUrl && 'event banner',
      !event.eventLogoUrl && !organization?.logoUrl && 'event or organization logo',
      !(await TicketCategory.exists({ eventId: event._id })) && 'at least one ticket category',
    ].filter(Boolean);
    if (missing.length) throw new AppError('INVALID', `Cannot publish yet. Missing: ${missing.join(', ')}`);
  }
  if (event.cancelledAt && next.registrationStatus === 'open') {
    throw new AppError('CONFLICT', 'A cancelled event cannot reopen registrations');
  }
  // The filter re-checks the takedown atomically, so an organizer cannot race an admin.
  const updated = await Event.findOneAndUpdate(
    {
      _id: event._id, publicationStatus: mongoose.trusted({ $ne: 'taken_down' }),
      ...(next.registrationStatus === 'open' ? { cancelledAt: null } : {}),
    },
    next, { returnDocument: 'after', runValidators: true });
  if (!updated) throw new AppError('CONFLICT', 'This event was taken down or cancelled');
  return updated;
}

/** Permanent. A published page stays visible, marked as cancelled. */
/**
 * WHAT:  Marks the event cancelled and closes registrations.
 * WHY:   Irreversible; the public page stays visible as cancelled.
 * WHERE: POST /events/:id/cancel.
 */
export async function cancelEvent(orgId: string, eventId: string) {
  const event = await getOwnedEvent(orgId, eventId);
  await Event.updateOne({ _id: event._id, cancelledAt: null }, { cancelledAt: new Date(), registrationStatus: 'closed' });
  return getOwnedEvent(orgId, eventId);
}

/**
 * WHAT:  Deletes a ticket category that has no registrations.
 * WHY:   Protects history and counters.
 * WHERE: DELETE tickets.
 */
export async function deleteTicketCategory(orgId: string, eventId: string, ticketId: string) {
  assertId(ticketId, 'Ticket category');
  const event = await getOwnedEvent(orgId, eventId);
  const ticket = await TicketCategory.findOne({ _id: ticketId, eventId: event._id });
  if (!ticket) throw new AppError('NOT_FOUND', 'Ticket category not found');
  const used = await Registration.exists({ ticketCategoryId: ticket._id });
  // registeredCount in the filter closes the gap with a registration arriving right now.
  const removed = !used && (await TicketCategory.deleteOne({ _id: ticket._id, registeredCount: 0 })).deletedCount;
  if (!removed) throw new AppError('CONFLICT', 'This category has registrations and cannot be deleted');
}

/** Soft delete: participant records are kept and the slug stays reserved. */
/**
 * WHAT:  Soft-deletes an event.
 * WHY:   Keeps participant records and reserves the slug.
 * WHERE: DELETE /events/:id.
 */
export async function deleteEvent(orgId: string, eventId: string) {
  const event = await getOwnedEvent(orgId, eventId);
  await Event.updateOne({ _id: event._id }, { deletedAt: new Date(), registrationStatus: 'closed' });
}

/**
 * WHAT:  Saves the landing page fields of an owned event.
 * WHY:   Whitelisted fields only.
 * WHERE: PUT landing-page.
 */
export async function updateLandingPage(orgId: string, eventId: string, changes: Record<string, unknown>) {
  const event = await getOwnedEvent(orgId, eventId);
  const page = await LandingPage.findOne({ eventId: event._id }).orFail();
  page.set(pick(changes, ['templateKey', 'themeSettings', 'sections', 'headline', 'description', 'highlights', 'heroImageUrl']));
  return page.save();
}

/**
 * WHAT:  Replaces the registration form fields and bumps its version.
 * WHY:   Fields keep their _id while their key is unchanged, so old answers still map to them.
 * WHERE: PUT registration-form.
 */
export async function updateForm(orgId: string, eventId: string, fields: object[]) {
  const event = await getOwnedEvent(orgId, eventId);
  const form = await RegistrationForm.findOne({ eventId: event._id }).orFail();
    // A field keeps its identity across edits as long as its fieldKey is unchanged.
  const ids = new Map(form.fields.map((f: any) => [f.fieldKey, f._id]));
  form.set('fields', (fields as any[]).map((f) => ({ ...f, _id: ids.get(f.fieldKey) })));
  form.version += 1;
  return form.save();
}

type TicketInput = { name: string; description?: string; quantity: number; registrationStartAt?: Date; registrationEndAt?: Date };
const TICKET_KEYS = ['name', 'description', 'quantity', 'registrationStartAt', 'registrationEndAt'] as const;

/**
 * WHAT:  Creates a ticket category; dates default to the existing window.
 * WHY:   Duplicate names return a friendly conflict.
 * WHERE: POST tickets.
 */
export async function createTicketCategory(orgId: string, eventId: string, input: TicketInput) {
  const event = await getOwnedEvent(orgId, eventId);
  // Without explicit dates a new category shares the window of the existing ones.
  const sibling = await TicketCategory.findOne({ eventId: event._id }).sort({ createdAt: 1 }).lean();
  const window = sibling ? { registrationStartAt: sibling.registrationStartAt, registrationEndAt: sibling.registrationEndAt } : defaultWindow(event);
  try {
    return await TicketCategory.create({ ...window, ...pick(input, TICKET_KEYS), eventId: event._id });
  } catch (error: any) {
    if (error?.code === 11000) throw new AppError('CONFLICT', 'A ticket category with this name already exists');
    throw error;
  }
}

/**
 * WHAT:  Edits a ticket in a transaction; quantity cannot drop below registered count.
 * WHY:   No overbooking.
 * WHERE: PATCH tickets.
 */
export async function updateTicketCategory(orgId: string, eventId: string, ticketId: string, changes: Partial<TicketInput>) {
  assertId(ticketId, 'Ticket category');
  return mongoose.connection.transaction(async (session) => {
    const event = await getOwnedEvent(orgId, eventId, session);
    const ticket = await TicketCategory.findOne({ _id: ticketId, eventId: event._id }).session(session);
    if (!ticket) throw new AppError('NOT_FOUND', 'Ticket category not found');
    ticket.set(pick(changes, TICKET_KEYS));
    if (ticket.quantity < ticket.registeredCount) {
      throw new AppError('CONFLICT', `Quantity cannot be below the ${ticket.registeredCount} already registered`);
    }
    return ticket.save({ session });
  });
}

type EventData = Record<string, any> & { _id: mongoose.Types.ObjectId; maxRegistrations: number; registeredCount: number };

/** Page, form and ticket availability. Shared by the public page and the owner's preview. */
/**
 * WHAT:  Builds the full bundle for the public page/preview: event, organization, landingPage, formSchema, tickets and registrationEligibility.
 * WHY:   One request renders the whole page; also computes why a ticket cannot be booked (sold out, not open yet, closed...).
 * WHERE: getPublicEvent, previewEvent.
 */
async function pageData(event: EventData, includeHidden = false) {
  const [page, form, tickets] = await Promise.all([
    LandingPage.findOne({ eventId: event._id }).lean(),
    RegistrationForm.findOne({ eventId: event._id }).lean(),
    TicketCategory.find({ eventId: event._id }).lean(),
  ]);
  if (page) page.sections = page.sections.filter((s) => includeHidden || s.isVisible).sort((a, b) => a.displayOrder - b.displayOrder) as typeof page.sections;
  form?.fields.sort((a, b) => a.displayOrder - b.displayOrder);

  const now = new Date();
  const seatsLeft = Math.max(event.maxRegistrations - event.registeredCount, 0);
  const todayStart = new Date(now.toISOString().slice(0, 10));
  const availability = tickets.map((t) => {
    const remaining = Math.max(Math.min(t.quantity - t.registeredCount, seatsLeft), 0);
    // Why a category cannot be booked, so the page can explain it.
    const status = event.cancelledAt ? 'cancelled' : event.registrationStatus !== 'open' ? 'closed'
      : event.eventDate < todayStart ? 'ended' : t.registrationStartAt > now ? 'not_open_yet'
      : t.registrationEndAt < now ? 'ended' : remaining <= 0 ? 'sold_out' : 'available';
    return {
      id: String(t._id), name: t.name, remaining, quantity: t.quantity, registeredCount: t.registeredCount,
      registrationStartAt: t.registrationStartAt, registrationEndAt: t.registrationEndAt,
      status, available: status === 'available',
    };
  });
  const organization = await Organization.findById(event.organizationId).select('name logoUrl description').lean();
  const { organizationId: _o, registeredCount: _r, deletedAt: _d, _id, ...rawEvent } = event;
  const publicEvent = {
    ...rawEvent, _id, id: String(_id), organizationId: String(_o), galleryImages: rawEvent.galleryUrls ?? [],
    confirmedRegistrations: _r, remainingSeats: seatsLeft,
    registrationStartAt: tickets[0]?.registrationStartAt ?? null,
    registrationEndAt: tickets[0]?.registrationEndAt ?? null,
  };
  const landingPage = page ? landingToUi(page, { name: event.name, description: event.description }, includeHidden) : null;
  const formSchema = form ? { id: String(form._id), eventId: String(form.eventId), version: form.version, updatedAt: form.updatedAt,
    fields: form.fields.map((field: any) => ({ id: String(field._id), key: field.fieldKey, label: field.label, type: field.fieldType, required: field.isRequired, order: field.displayOrder, placeholder: field.placeholder ?? '', options: field.options ?? [], validationRules: field.validationRules ?? {} })) } : null;
  const ticketRows = availability.map((a) => ticketDto({ ...tickets.find((t) => String(t._id) === a.id), ...a }, String(event._id)));
  const registrationEligibility = { isOpen: !event.cancelledAt && event.registrationStatus === 'open' && event.publicationStatus === 'published' && seatsLeft > 0, reason: event.cancelledAt ? 'Event cancelled' : event.registrationStatus !== 'open' ? 'Registration closed' : seatsLeft <= 0 ? 'Event full' : null };
  return { event: publicEvent, page, form, organization: organization ? { name: organization.name, logoUrl: organization.logoUrl ?? '', description: organization.description ?? '' } : { name: '', logoUrl: '', description: '' }, landingPage, formSchema, tickets: ticketRows, registrationEligibility };
}

/**
 * WHAT:  Owner version of the bundle (includes drafts and hidden sections).
 * WHY:   Preview and builder screens.
 * WHERE: GET preview/landing-page/tickets/registration-form.
 */
export async function previewEvent(orgId: string, eventId: string) {
  return pageData((await getOwnedEvent(orgId, eventId)).toObject(), true);
}

/** Everything the public landing page needs. Drafts and removed events are invisible. */
/**
 * WHAT:  Public version of the bundle; only published events of active organizations.
 * WHY:   Drafts and removed events are invisible to visitors.
 * WHERE: GET /public/events/:slug.
 */
export async function getPublicEvent(slug: string) {
  if (typeof slug !== 'string') throw new AppError('NOT_FOUND', 'Event not found');
  const event = await Event.findOne({ slug: slug.toLowerCase(), publicationStatus: 'published', deletedAt: null }).lean();
  if (!event || !(await Organization.exists({ _id: event.organizationId, status: 'active' }))) {
    throw new AppError('NOT_FOUND', 'Event not found');
  }
  return pageData(event);
}
