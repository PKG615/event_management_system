/**
 * FILE: Organization event management endpoints, mounted at /api/v1/events (organization token required).
 * Covers the whole event-creation journey: details -> landing page -> registration form -> tickets -> publish -> participants.
 * All responses use the shapes the Angular screens expect (see services/contract.ts).
 */
import { Router } from 'express';
import * as s from '../http/schemas.js';
import { me, param, requireRole, type Context } from '../http/context.js';
import { TicketCategory } from '../models/index.js';
import * as events from '../services/events.js';
import * as registrations from '../services/registrations.js';
import { exportRegistrationsCsv } from '../services/exportCsv.js';
import { assertOwnMedia, releaseUnusedMedia } from '../services/uploads.js';
import { LandingPage } from '../models/index.js';
import { generateSlug } from '../services/slug.js';
import { eventAnalytics, setCapacity, validateForm, verifyTicket } from '../services/eventTools.js';
import { analyticsDto, eventDto, formFromUi, isUiForm, isUiLanding, landingFromUi, participantDto, ticketDto } from '../services/contract.js';

/**
 * WHAT:  Alias of eventDto(): adds id, galleryImages, confirmedRegistrations, remainingSeats and the "cancelled" status.
 * WHY:   The Angular EventRecord differs slightly from the MongoDB document.
 * WHERE: Every route below that returns { event }.
 */
const eventResponse = eventDto;

// Every handler passes me(req) to a service that filters by owner.
/**
 * WHAT:  Router factory; router.use(requireRole) protects every route.
 * WHY:   Every handler passes me(req) to a service that filters by owner, so one organization can never read another's event.
 * WHERE: app.ts -> v1.use('/events').
 */
export function eventRoutes({ config, storage }: Context) {
  const router = Router();
  router.use(requireRole(config, 'organization'));

  /**
   * WHAT:  API: GET /events -> { events }. All non-deleted events of the organization.
   * WHY:   Events list page.
   * WHERE: pages/events/events-list.ts
   */
  router.get('/', async (req, res) => {
    res.json({ events: (await events.listEvents(me(req))).map(eventResponse) });
  });
  /**
   * WHAT:  API: POST /events. Creates an event (draft); with publish:true also creates a General Admission ticket and publishes. Returns { event, publishWarning? }.
   * WHY:   Step 1 of event creation. A publish problem must not hide the saved event, so it is returned as publishWarning.
   * WHERE: pages/events/event-editor.ts save()
   */
  router.post('/', async (req, res) => {
    const { publish, ...body } = s.createEventWithPublish.parse(req.body);
    await assertOwnMedia(me(req), [body.bannerUrl, body.eventLogoUrl, ...(body.galleryUrls ?? [])]);
    let event: any = await events.createEvent(me(req), { ...body, slug: body.slug ?? generateSlug(body.name) });
    let publishWarning: string | undefined;
    if (publish) {
      // The event is already saved; a publish problem must not hide that, so it is reported next to the event.
      try {
        await events.createDefaultTicket(event);
        event = await events.setStatus(me(req), String(event._id), { publicationStatus: 'published' });
      } catch (error) {
        publishWarning = error instanceof Error ? error.message : 'The event was saved but could not be published.';
      }
    }
    res.status(201).json({ event: eventResponse(event), ...(publishWarning ? { publishWarning } : {}) });
  });
  /**
   * WHAT:  API: GET /events/:eventId -> { event }.
   * WHY:   Loads one owned event.
   * WHERE: event-editor (edit mode), event-manage, form-builder.
   */
  router.get('/:eventId', async (req, res) => {
    res.json({ event: eventResponse(await events.getOwnedEvent(me(req), param(req, 'eventId'))) });
  });
  /**
   * WHAT:  API: PATCH /events/:eventId. Updates event details, media and slug.
   * WHY:   Edit screen and custom-slug field in Event Operations.
   * WHERE: event-editor.ts, event-manage.ts
   */
  router.patch('/:eventId', async (req, res) => {
    const body = s.updateEvent.parse(req.body);
    await assertOwnMedia(me(req), [body.bannerUrl, body.eventLogoUrl, ...(body.galleryUrls ?? [])]);
    const before = await events.getOwnedEvent(me(req), param(req, 'eventId'));
    const oldMedia = [before.bannerUrl, before.eventLogoUrl, ...(before.galleryUrls ?? [])];
    const updated = await events.updateEvent(me(req), param(req, 'eventId'), body);
    // A replaced banner/logo or a removed gallery image is deleted from storage when nothing else uses it.
    await releaseUnusedMedia(storage, me(req), oldMedia);
    res.json({ event: eventResponse(updated) });
  });
  /**
   * WHAT:  API: DELETE /events/:eventId. Soft delete (204).
   * WHY:   Participant records are kept and the slug stays reserved.
   * WHERE: event-manage.ts
   */
  router.delete('/:eventId', async (req, res) => {
    await events.deleteEvent(me(req), param(req, 'eventId'));
    res.status(204).end();
  });
  /**
   * WHAT:  API: PATCH /events/:eventId/status. Raw publication/registration status change.
   * WHY:   Generic API entry; the UI mostly uses the named actions below.
   * WHERE: API clients, tests.
   */
  router.patch('/:eventId/status', async (req, res) => {
    res.json({ event: eventResponse(await events.setStatus(me(req), param(req, 'eventId'), s.status.parse(req.body))) });
  });
  /**
   * WHAT:  API: POST /events/:eventId/publish | unpublish | close-registrations | reopen-registrations. One-click status actions, each returns { event }.
   * WHY:   Publishing checks banner, logo and at least one ticket category; the others just flip the status.
   * WHERE: event-manage.ts buttons.
   */
  for (const [name, change] of [
    ['publish', { publicationStatus: 'published' }], ['unpublish', { publicationStatus: 'unpublished' }],
    ['close-registrations', { registrationStatus: 'closed' }], ['reopen-registrations', { registrationStatus: 'open' }],
  ] as const) {
    router.post(`/:eventId/${name}`, async (req, res) => {
      res.json({ event: eventResponse(await events.setStatus(me(req), param(req, 'eventId'), change)) });
    });
  }
  /**
   * WHAT:  API: PUT /events/:eventId/capacity. Changes max seats and/or the registration window of all tickets (null dates are ignored).
   * WHY:   Capacity card on the tickets page.
   * WHERE: pages/events/ticket-manager.ts
   */
  router.put('/:eventId/capacity', async (req, res) => {
    // The ticket screen sends null for an empty date; that means "leave it as it is".
    const input = Object.fromEntries(Object.entries(req.body ?? {}).filter(([, v]) => v !== null && v !== ''));
    res.json({ event: eventResponse(await setCapacity(me(req), param(req, 'eventId'), s.capacity.parse(input))) });
  });
  /**
   * WHAT:  API: GET /events/:eventId/analytics -> { analytics, event }.
   * WHY:   Charts and counters in Event Operations.
   * WHERE: pages/events/event-manage.ts
   */
  router.get('/:eventId/analytics', async (req, res) => {
    const event = await events.getOwnedEvent(me(req), param(req, 'eventId'));
    res.json({ analytics: analyticsDto(await eventAnalytics(me(req), param(req, 'eventId'))), event: eventResponse(event) });
  });
  /**
   * WHAT:  API: POST /events/:eventId/cancel. Permanently cancels the event; its public page stays visible marked as cancelled.
   * WHY:   Cancel is irreversible by design.
   * WHERE: event-manage.ts
   */
  router.post('/:eventId/cancel', async (req, res) => {
    res.json({ event: eventResponse(await events.cancelEvent(me(req), param(req, 'eventId'))) });
  });
  /**
   * WHAT:  API: GET /events/:eventId/preview. Full public bundle (event, page, form, tickets) for the owner, including drafts.
   * WHY:   Lets the organizer see exactly what visitors will see.
   * WHERE: API clients.
   */
  router.get('/:eventId/preview', async (req, res) => {
    res.json(await events.previewEvent(me(req), param(req, 'eventId')));
  });

  /**
   * WHAT:  API: GET /events/:eventId/landing-page -> { landingPage, event }. Includes hidden sections.
   * WHY:   Page builder must show hidden sections so they are not lost on the next save.
   * WHERE: pages/events/page-builder.ts
   */
  router.get('/:eventId/landing-page', async (req, res) => {
    const preview = await events.previewEvent(me(req), param(req, 'eventId'));
    res.json({ landingPage: preview.landingPage, event: preview.event });
  });
  /**
   * WHAT:  API: PUT /events/:eventId/landing-page. Saves the page builder content (accepts the builder shape or the stored shape).
   * WHY:   Step 2 of event creation.
   * WHERE: page-builder.ts save()
   */
  router.put('/:eventId/landing-page', async (req, res) => {
    // The page builder sends its own shape; API clients may also send the stored shape.
    const body = s.landingPage.parse(isUiLanding(req.body) ? landingFromUi(req.body) : req.body);
    const media = ((body.sections ?? []) as any[]).flatMap((section) => [
      ...(section.mediaUrls ?? []),
      ...(Array.isArray(section.content) ? section.content.flatMap((c: any) => [c.photoUrl, c.logoUrl]) : []),
    ]);
    await assertOwnMedia(me(req), [...media, body.heroImageUrl]);
    const owned = await events.getOwnedEvent(me(req), param(req, 'eventId'));
    const oldPage = await LandingPage.findOne({ eventId: owned._id }).lean();
    const oldMedia = [oldPage?.heroImageUrl, ...((oldPage?.sections ?? []) as any[]).flatMap((x) => [
      ...(x.mediaUrls ?? []), ...(Array.isArray(x.content) ? x.content.flatMap((c: any) => [c.photoUrl, c.logoUrl]) : []),
    ])];
    await events.updateLandingPage(me(req), param(req, 'eventId'), body);
    await releaseUnusedMedia(storage, me(req), oldMedia);
    const preview = await events.previewEvent(me(req), param(req, 'eventId'));
    res.json({ landingPage: preview.landingPage });
  });

  /**
   * WHAT:  API: POST /events/:eventId/landing-page/preview -> { preview }. Validates an unsaved draft and returns it inside the public bundle.
   * WHY:   Preview before saving.
   * WHERE: page-builder.ts openPreview()
   */
  router.post('/:eventId/landing-page/preview', async (req, res) => {
    const preview = await events.previewEvent(me(req), param(req, 'eventId'));
    if (isUiLanding(req.body)) {
      // Validate exactly what a save would accept, then show the unsaved draft inside the normal public bundle.
      s.landingPage.parse(landingFromUi(req.body));
      const { page: _page, form: _form, ...bundle } = preview as any;
      res.json({ preview: { ...bundle, landingPage: { ...req.body, eventId: String(preview.event.id) } } });
      return;
    }
    const draft = s.landingPage.parse(req.body);
    const sections = ((draft.sections ?? preview.page?.sections ?? []) as any[])
      .filter((x) => x.isVisible !== false).sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({ ...preview, page: { ...preview.page, ...draft, sections } });
  });

  /**
   * WHAT:  API: GET /events/:eventId/registration-form -> { formSchema }.
   * WHY:   Loads the fields visitors will fill in.
   * WHERE: form-builder.ts, page-builder.ts
   */
  router.get('/:eventId/registration-form', async (req, res) => {
    const preview = await events.previewEvent(me(req), param(req, 'eventId'));
    res.json({ formSchema: preview.formSchema });
  });
  /**
   * WHAT:  API: POST /events/:eventId/registration-form/validate. Runs model rules without saving.
   * WHY:   Dry-run for API clients.
   * WHERE: API clients.
   */
  router.post('/:eventId/registration-form/validate', async (req, res) => {
    await events.getOwnedEvent(me(req), param(req, 'eventId'));
    res.json(await validateForm(s.form.parse({ fields: isUiForm(req.body) ? formFromUi(req.body.fields) : req.body?.fields }).fields));
  });
  /**
   * WHAT:  API: PUT /events/:eventId/registration-form. Replaces the form fields (keys stay stable so old answers still match).
   * WHY:   Step 3 of event creation.
   * WHERE: form-builder.ts save
   */
  router.put('/:eventId/registration-form', async (req, res) => {
    const fields = isUiForm(req.body) ? formFromUi(req.body.fields) : req.body?.fields;
    await events.updateForm(me(req), param(req, 'eventId'), s.form.parse({ fields }).fields);
    const preview = await events.previewEvent(me(req), param(req, 'eventId'));
    res.json({ formSchema: preview.formSchema });
  });

  /**
   * WHAT:  API: GET /events/:eventId/tickets -> { tickets, event } with live availability.
   * WHY:   Ticket manager and page-builder summary.
   * WHERE: ticket-manager.ts, page-builder.ts
   */
  router.get('/:eventId/tickets', async (req, res) => {
    const preview = await events.previewEvent(me(req), param(req, 'eventId'));
    res.json({ tickets: preview.tickets, event: preview.event });
  });
  // Ticket writes answer with the saved category and the full list, which is what the ticket screen renders.
  /**
   * WHAT:  Helper that returns the saved ticket plus the full ticket list.
   * WHY:   The ticket screen replaces its list with the response, saving a second request.
   * WHERE: POST/PATCH tickets below.
   */
  const ticketReply = async (orgId: string, eventId: string, ticketId: string) => {
    const preview = await events.previewEvent(orgId, eventId);
    return { ticket: preview.tickets.find((t: any) => t.id === ticketId), tickets: preview.tickets };
  };
  /**
   * WHAT:  API: POST /events/:eventId/tickets. Creates a ticket category (dates default to the event window).
   * WHY:   Step 4 of event creation (at least one ticket is required to publish).
   * WHERE: ticket-manager.ts saveTicket()
   */
  router.post('/:eventId/tickets', async (req, res) => {
    const created: any = await events.createTicketCategory(me(req), param(req, 'eventId'), s.createTicket.parse(req.body));
    res.status(201).json(await ticketReply(me(req), param(req, 'eventId'), String(created._id)));
  });
  /**
   * WHAT:  API: PATCH /events/:eventId/tickets/:ticketId. Edits name, description or quantity (never below confirmed count).
   * WHY:   Prevents overbooking already sold seats.
   * WHERE: ticket-manager.ts
   */
  router.patch('/:eventId/tickets/:ticketId', async (req, res) => {
    await events.updateTicketCategory(me(req), param(req, 'eventId'), param(req, 'ticketId'), s.updateTicket.parse(req.body));
    res.json(await ticketReply(me(req), param(req, 'eventId'), param(req, 'ticketId')));
  });
  /**
   * WHAT:  API: DELETE /events/:eventId/tickets/:ticketId (204). Only allowed while nobody registered.
   * WHY:   Protects existing registrations.
   * WHERE: ticket-manager.ts removeTicket()
   */
  router.delete('/:eventId/tickets/:ticketId', async (req, res) => {
    await events.deleteTicketCategory(me(req), param(req, 'eventId'), param(req, 'ticketId'));
    res.status(204).end();
  });

  /**
   * WHAT:  Helper: map of ticket id -> name for an event.
   * WHY:   Participant rows show the ticket name, not just an id.
   * WHERE: participants routes.
   */
  const ticketNames = async (eventId: string) => new Map((await TicketCategory.find({ eventId }).select('name').lean()).map((t) => [String(t._id), t.name]));
  /**
   * WHAT:  API: GET /events/:eventId/participants -> { participants } (filters: search, ticket, from, to).
   * WHY:   Participant table.
   * WHERE: event-manage.ts
   */
  router.get('/:eventId/participants', async (req, res) => {
    const query = s.participantQuery.parse(req.query);
    const result = await registrations.listRegistrations(me(req), param(req, 'eventId'), { ...query, limit: query.limit ?? 100 });
    const names = await ticketNames(param(req, 'eventId'));
    res.json({ participants: result.items.map((r: any) => participantDto(r, names)), total: result.total, page: result.page, limit: result.limit });
  });
  /**
   * WHAT:  API: GET /events/:eventId/participants/export?format=csv. Downloads a CSV (formula-injection safe).
   * WHY:   Organizers analyse attendees in Excel.
   * WHERE: ApiClient.exportParticipantsCsv()
   */
  /**
   * WHAT:  API: POST /events/:eventId/verify-ticket { code } -> { valid, participantName, ticketCategoryName, ... }.
   * WHY:   Check-in desk: the scanned QR text is looked up in the database for this organizer's event; QR data alone is never trusted.
   * WHERE: event-manage.ts "Verify ticket" card.
   */
  router.post('/:eventId/verify-ticket', async (req, res) => {
    res.json(await verifyTicket(me(req), param(req, 'eventId'), s.verifyTicket.parse(req.body).code));
  });
  router.get('/:eventId/participants/export', async (req, res) => {
    const { format: _format, ...filters } = s.participantQuery.extend({ format: s.exportQuery.shape.format }).parse(req.query);
    const csv = await exportRegistrationsCsv(me(req), param(req, 'eventId'), filters);
    res.attachment('participants.csv').type('text/csv; charset=utf-8').send(`﻿${csv}`);
  });
  /**
   * WHAT:  API: GET .../participants/:registrationId -> { participant, emailLogs }.
   * WHY:   Detail drawer with answers and e-mail delivery status.
   * WHERE: event-manage.ts
   */
  router.get('/:eventId/participants/:registrationId', async (req, res) => {
    const reg: any = await registrations.getRegistration(me(req), param(req, 'eventId'), param(req, 'registrationId'));
    const event = await events.getOwnedEvent(me(req), param(req, 'eventId'));
    const confirmation = reg.confirmation;
    res.json({
      participant: participantDto(reg, await ticketNames(param(req, 'eventId')), event.name),
      emailLogs: confirmation ? [{ id: `${reg._id}-confirmation`, provider: 'smtp', status: confirmation.status, subject: `Registration confirmation: ${event.name}`, error_message: confirmation.lastError ?? null, created_at: reg.updatedAt ?? reg.registeredAt }] : [],
    });
  });
  /**
   * WHAT:  API: POST .../participants/:registrationId/cancel (204). Cancels a registration and frees the seat.
   * WHY:   Organizer-side cancellation.
   * WHERE: API clients.
   */
  router.post('/:eventId/participants/:registrationId/cancel', async (req, res) => {
    await registrations.cancelRegistration(me(req), param(req, 'eventId'), param(req, 'registrationId'));
    res.status(204).end();
  });
  return router;
}
