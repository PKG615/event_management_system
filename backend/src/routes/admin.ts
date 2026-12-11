/**
 * FILE: Platform-admin endpoints, mounted at /api/v1/admin. Separate login and token role from organizations.
 */
import { Router } from 'express';
import * as s from '../http/schemas.js';
import { limiter, me, param, requireRole, type Context } from '../http/context.js';
import { Event, Organization, PlatformAdmin, TicketCategory, ContactMessage } from '../models/index.js';
import { login, logout } from '../services/auth.js';
import * as admin from '../services/admin.js';
import { adminListEvents, adminOverview, adminRegistrationTotals } from '../services/eventTools.js';
import { createEvent, setStatus } from '../services/events.js';
import { generateSlug } from '../services/slug.js';
import { assertOwnMedia } from '../services/uploads.js';
import * as reports from '../services/reports.js';

/** Separate login, separate token role: organization tokens get 403 here. */
/**
 * WHAT:  Router factory for the admin panel API.
 * WHY:   Platform moderation is isolated from organization APIs.
 * WHERE: app.ts -> v1.use('/admin').
 */
export function adminRoutes({ config }: Context) {
  const router = Router();

  /**
   * WHAT:  API: GET /admin/auth/status -> { configured }.
   * WHY:   Admin login page can tell whether an admin exists. Admins are created only with `npm run admin:create`.
   * WHERE: pages/admin/admin-login.ts
   */
  router.get('/auth/status', async (_req, res) => {
    const configured = await PlatformAdmin.exists({});
    // Admin accounts are provisioned out-of-band with `npm run admin:create`;
    // never expose an unauthenticated first-admin claim endpoint.
    res.json({ configured: Boolean(configured), mode: 'env' });
  });

  /**
   * WHAT:  API: POST /admin/auth/login -> { token, admin }. Rate limited (10 / 15 min).
   * WHY:   Separate admin session.
   * WHERE: admin-login.ts
   */
  router.post('/auth/login', limiter(config, 10), async (req, res) => {
    const { email, password } = s.credentials.parse(req.body);
    const token = await login(config.jwtSecret, 'admin', email, password, config.tokenTtl);
    const admin = await PlatformAdmin.findOne({ email: email.trim().toLowerCase() }).select('_id email').lean();
    res.json({ token, admin: admin ? { id: String(admin._id), email: admin.email } : null });
  });

  /**
   * WHAT:  Everything below needs an admin token.
   * WHY:   Organization tokens receive 403 here.
   * WHERE: Routes below.
   */
  router.use(requireRole(config, 'admin'));

  /**
   * WHAT:  API: GET /admin/auth/me. Restores the admin session.
   * WHY:   Page refresh.
   * WHERE: AuthStore
   */
  router.get('/auth/me', async (req, res) => {
    const admin = await PlatformAdmin.findById(me(req)).select('_id email').lean();
    res.json({ admin: admin ? { id: String(admin._id), email: admin.email } : null });
  });
  /**
   * WHAT:  API: POST /admin/auth/logout. Revokes admin tokens.
   * WHY:   Server-side logout.
   * WHERE: AuthStore
   */
  router.post('/auth/logout', async (req, res) => {
    await logout('admin', me(req));
    res.status(204).end();
  });
  /**
   * WHAT:  API: GET /admin/contact-messages (paged) -> { messages, total, unread }.
   * WHY:   Admin inbox for contact form messages and event reports.
   * WHERE: admin-dashboard.ts
   */
  router.get('/contact-messages', async (req, res) => {
    const { page, limit } = s.pageQuery.parse(req.query);
    const [messages, total, unread] = await Promise.all([
      ContactMessage.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ContactMessage.countDocuments(),
      ContactMessage.countDocuments({ status: 'new' }),
    ]);
    res.json({ messages: messages.map((item: any) => ({ ...item, id: String(item._id) })), total, unread, page, limit });
  });
  /**
   * WHAT:  API: PATCH /admin/contact-messages/:id/status (read | replied | archived).
   * WHY:   Inbox workflow.
   * WHERE: admin-dashboard.ts
   */
  router.patch('/contact-messages/:id/status', async (req, res) => {
    const { status } = s.contactMessageStatus.parse(req.body);
    const message = await ContactMessage.findByIdAndUpdate(param(req, 'id'), { status }, { new: true, runValidators: true }).lean();
    if (!message) throw new (await import('../errors.js')).AppError('NOT_FOUND', 'Contact message not found');
    res.json({ message: { ...message, id: String(message._id) } });
  });

  /**
   * WHAT:  API: GET /admin/overview -> { overview } counters.
   * WHY:   Admin metric cards.
   * WHERE: admin-dashboard.ts
   */
  router.get('/overview', async (_req, res) => { res.json({ overview: await adminOverview() }); });
  /**
   * WHAT:  API: GET /admin/analytics/registrations. Overview plus top events.
   * WHY:   Reporting.
   * WHERE: API clients.
   */
  router.get('/analytics/registrations', async (_req, res) => { res.json({ overview: await adminRegistrationTotals() }); });
  /**
   * WHAT:  API: GET /admin/organizations (paged) with event and registration counts.
   * WHY:   Organization management table.
   * WHERE: admin-dashboard.ts
   */
  router.get('/organizations', async (req, res) => {
    const { page, limit } = s.pageQuery.parse(req.query);
    const [items, total] = await Promise.all([
      Organization.find().select('-tokenVersion').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Organization.estimatedDocumentCount(),
    ]);
    const organizations = await Promise.all(items.map(async (org: any) => {
      const [eventCount, registrationRows] = await Promise.all([
        Event.countDocuments({ organizationId: org._id, deletedAt: null }),
        Event.aggregate([{ $match: { organizationId: org._id } }, { $group: { _id: null, count: { $sum: '$registeredCount' } } }]),
      ]);
      return { ...org, id: String(org._id), eventCount, registrationCount: registrationRows[0]?.count ?? 0 };
    }));
    res.json({ organizations, items: organizations, total, page, limit });
  });
  /**
   * WHAT:  API: PATCH /admin/organizations/:id/status (active | deactivated, reason required). 204.
   * WHY:   Deactivation hides all events and blocks login; recorded in the audit log.
   * WHERE: admin-dashboard.ts
   */
  router.patch('/organizations/:id/status', async (req, res) => {
    const { status, reason } = s.adminOrgStatus.parse(req.body);
    const action = status === 'active' ? admin.activateOrganization : admin.deactivateOrganization;
    await action(me(req), param(req, 'id'), reason);
    res.status(204).end();
  });
  /**
   * WHAT:  API: POST /admin/events. Admin creates (and optionally publishes) an event for an organization, with a first ticket.
   * WHY:   Support/demo use.
   * WHERE: admin-dashboard.ts create-event form
   */
  router.post('/events', async (req, res) => {
    const body = s.adminCreateEvent.parse(req.body);
    const organization = await Organization.findOne({ _id: body.organizationId, status: 'active' });
    if (!organization) throw new (await import('../errors.js')).AppError('NOT_FOUND', 'Active organization not found');
    await assertOwnMedia(body.organizationId, [body.bannerUrl, body.eventLogoUrl, ...(body.galleryUrls ?? [])]);
    const event = await createEvent(body.organizationId, { ...body, slug: body.slug ?? generateSlug(body.name) });
    const start = body.registrationStartAt ?? new Date();
    const end = body.registrationEndAt ?? new Date(new Date().setFullYear(new Date().getFullYear() + 1));
    await TicketCategory.create({ eventId: event._id, name: body.ticketName, quantity: body.ticketQuantity, registrationStartAt: start, registrationEndAt: end });
    const result: any = body.publish ? await setStatus(body.organizationId, String(event._id), { publicationStatus: 'published' }) : event;
    res.status(201).json({ event: { ...result.toObject(), id: String(result._id), galleryImages: result.galleryUrls ?? [], confirmedRegistrations: result.registeredCount, remainingSeats: Math.max(result.maxRegistrations - result.registeredCount, 0) } });
  });
  /**
   * WHAT:  API: PATCH /admin/events/:id. Admin edits an event.
   * WHY:   Moderation fixes.
   * WHERE: API clients.
   */
  router.patch('/events/:id', async (req, res) => {
    const body = s.updateEvent.parse(req.body);
    const event = await Event.findOne({ _id: param(req, 'id'), deletedAt: null });
    if (!event) throw new (await import('../errors.js')).AppError('NOT_FOUND', 'Event not found');
    await assertOwnMedia(String(event.organizationId), [body.bannerUrl, body.eventLogoUrl, ...(body.galleryUrls ?? [])]);
    event.set(body);
    await event.save();
    res.json({ event });
  });
  /**
   * WHAT:  API: POST /admin/events/:id/publish.
   * WHY:   Admin publishes on behalf of an organization.
   * WHERE: admin-dashboard.ts
   */
  router.post('/events/:id/publish', async (req, res) => {
    const event = await Event.findOne({ _id: param(req, 'id'), deletedAt: null });
    if (!event) throw new (await import('../errors.js')).AppError('NOT_FOUND', 'Event not found');
    const updated = await setStatus(String(event.organizationId), String(event._id), { publicationStatus: 'published' });
    res.json({ event: updated });
  });
  /**
   * WHAT:  API: POST /admin/events/:id/unpublish.
   * WHY:   Admin hides an event.
   * WHERE: admin-dashboard.ts
   */
  router.post('/events/:id/unpublish', async (req, res) => {
    const event = await Event.findOne({ _id: param(req, 'id'), deletedAt: null });
    if (!event) throw new (await import('../errors.js')).AppError('NOT_FOUND', 'Event not found');
    const updated = await setStatus(String(event.organizationId), String(event._id), { publicationStatus: 'unpublished' });
    res.json({ event: updated });
  });

  /**
   * WHAT:  API: GET /admin/events (paged) -> { events }.
   * WHY:   Admin event table.
   * WHERE: admin-dashboard.ts
   */
  router.get('/events', async (req, res) => {
    const { page, limit } = s.pageQuery.parse(req.query);
    const result = await adminListEvents(page, limit);
    res.json({ ...result, events: result.items });
  });
  /**
   * WHAT:  API: POST /admin/events/:id/takedown (reason required). 204.
   * WHY:   Policy enforcement; organizer cannot re-publish it.
   * WHERE: admin-dashboard.ts
   */
  router.post('/events/:id/takedown', async (req, res) => {
    await reports.takeDownReportedEvent(me(req), param(req, 'id'), s.adminReason.parse(req.body).reason);
    res.status(204).end();
  });
  /**
   * WHAT:  API: GET /admin/reports?status=pending|reviewing|dismissed|action_taken|all&page&limit -> { reports, total, pending }.
   * WHY:   The moderation queue of visitor reports, linked to real events and organizations.
   * WHERE: admin-dashboard.ts Reports panel.
   */
  router.get('/reports', async (req, res) => {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    res.json(await reports.listReports(typeof req.query.status === 'string' ? req.query.status : undefined, page, limit));
  });
  /**
   * WHAT:  API: PATCH /admin/reports/:id { status: reviewing | dismissed, note? } (204).
   * WHY:   Tracks report status and who reviewed it; audited.
   * WHERE: admin-dashboard.ts Reports panel buttons.
   */
  router.patch('/reports/:id', async (req, res) => {
    const body = s.reviewReport.parse(req.body);
    await reports.reviewReport(me(req), param(req, 'id'), body.status, body.note);
    res.status(204).end();
  });
  /**
   * WHAT:  API: POST /admin/reports/:id/takedown { reason } (204). Takes the reported event down and resolves its open reports.
   * WHY:   One action closes the whole moderation case.
   * WHERE: admin-dashboard.ts Reports panel.
   */
  router.post('/reports/:id/takedown', async (req, res) => {
    const reason = s.adminReason.parse(req.body).reason;
    await reports.takeDownReportedEvent(me(req), await reports.reportEventId(param(req, 'id')), reason);
    res.status(204).end();
  });
  /**
   * WHAT:  API: POST /admin/events/:id/restore. Moves a taken-down event back to unpublished.
   * WHY:   Reverses a takedown; audited.
   * WHERE: admin-dashboard.ts
   */
  router.post('/events/:id/restore', async (req, res) => {
    const reason = req.body?.reason ? s.adminReason.parse(req.body).reason : 'Restored by platform administrator';
    await admin.restoreEvent(me(req), param(req, 'id'), reason);
    res.status(204).end();
  });
  return router;
}
