/**
 * FILE: Public (no login) endpoints, mounted at /api/v1/public: event directory, event page, registration, confirmation, report and contact form.
 */
import { Router } from 'express';
import multer from 'multer';
import { trusted } from 'mongoose';
import * as s from '../http/schemas.js';
import { limiter, param, type Context } from '../http/context.js';
import { getPublicEvent } from '../services/events.js';
import { Event, Organization, RegistrationForm, ContactMessage } from '../models/index.js';
import { createReport } from '../services/reports.js';
import { saveRegistrationFile } from '../services/uploads.js';
import { AppError } from '../errors.js';
import { register } from '../services/registrations.js';
import { getConfirmation, publicVerify } from '../services/eventTools.js';
import { defer } from '../http/defer.js';
import { sendConfirmation } from '../services/notifications.js';

/**
 * WHAT:  Router factory for visitor-facing endpoints.
 * WHY:   Visitors do not have accounts; abuse is limited by rate limiting.
 * WHERE: app.ts -> v1.use('/public').
 */
export function publicRoutes({ config, sendMail, storage }: Context) {
  const router = Router();
  // One file in memory, max 5 MB; type and size are checked again from the bytes in saveRegistrationFile().
  const fileUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5 } });

  /**
   * WHAT:  API: POST /public/contact. Stores a contact-form message for the admin inbox.
   * WHY:   Landing-site contact form.
   * WHERE: ApiClient.submitContactMessage()
   */
  router.post('/contact', limiter(config, 8), async (req, res) => {
    const body = s.contactMessage.parse(req.body);
    const message = await ContactMessage.create({ ...body, ipHash: undefined });
    res.status(201).json({ success: true, message: 'Your message has been received.', id: String(message._id) });
  });

  /**
   * WHAT:  API: GET /public/events -> { events }. Published events of active organizations with organization name/logo.
   * WHY:   This is what fills the home page. Drafts, taken-down and deleted events never appear.
   * WHERE: pages/home/home.ts
   */
  router.get('/events', async (_req, res) => {
    const rows = await Event.find({ publicationStatus: 'published', deletedAt: null, cancelledAt: null }).sort({ eventDate: 1 }).lean();
    const orgIds = [...new Set(rows.map((e) => String(e.organizationId)))];
    const orgs = await Organization.find({ _id: trusted({ $in: orgIds }), status: 'active' }).select('name logoUrl').lean();
    const byId = new Map(orgs.map((o) => [String(o._id), o]));
    const events = rows.filter((e) => byId.has(String(e.organizationId))).map((e) => {
      const org = byId.get(String(e.organizationId))!;
      return { ...e, id: String(e._id), galleryImages: e.galleryUrls ?? [], confirmedRegistrations: e.registeredCount, remainingSeats: Math.max(e.maxRegistrations - e.registeredCount, 0), organizationName: org.name, organizationLogoUrl: org.logoUrl ?? '' };
    });
    res.json({ events });
  });

  /**
   * WHAT:  API: POST /public/events/:slug/report. Visitor reports an event (reason, optional category, e-mail).
   * WHY:   Creates a real EventReport that feeds the admin moderation queue and counters; duplicate open reports from one e-mail are ignored.
   * WHERE: landing-renderer.ts report panel.
   */
  router.post('/events/:slug/report', limiter(config, 8), async (req, res) => {
    const body = s.reportEvent.parse(req.body);
    await createReport(param(req, 'slug').toLowerCase(), body);
    res.status(201).json({ success: true });
  });

  /**
   * WHAT:  API: POST /public/events/:slug/uploads (multipart: "file" + "fieldKey"). Stores a file for a file-upload field of the event's form.
   * WHY:   Visitors have no account, so this public route accepts only files for published events whose form really has that field;
   *        the file is saved under the organizer and can be attached to a registration of this event once.
   * WHERE: ApiClient.uploadPublicFormFile() from landing-renderer.ts.
   */
  router.post('/events/:slug/uploads', limiter(config, 30), fileUpload.single('file'), async (req, res) => {
    const event = await Event.findOne({ slug: param(req, 'slug').toLowerCase(), publicationStatus: 'published', deletedAt: null, cancelledAt: null }).lean();
    if (!event || !(await Organization.exists({ _id: event.organizationId, status: 'active' }))) throw new AppError('NOT_FOUND', 'Event not found');
    if (event.registrationStatus !== 'open') throw new AppError('CLOSED', 'Registration is closed');
    const form = await RegistrationForm.findOne({ eventId: event._id }).lean();
    const field = form?.fields.find((f) => f.fieldKey === String(req.body?.fieldKey ?? '') && f.fieldType === 'file_upload');
    if (!field) throw new AppError('INVALID', 'This form has no such file field');
    if (!req.file) throw new AppError('INVALID', 'Choose a file to upload');
    const limitMb = (field as any).validationRules?.maxFileSizeMb;
    const file = await saveRegistrationFile(storage, {
      orgId: String(event.organizationId), eventId: String(event._id), buffer: req.file.buffer, originalName: req.file.originalname,
      maxBytes: Math.min(5, typeof limitMb === 'number' ? limitMb : 5) * 1024 * 1024,
    });
    res.status(201).json({ file });
  });

  /**
   * WHAT:  API: GET /public/registrations/:code/verify -> { valid, status?, eventName?, ticketCategoryName? } (no personal data).
   * WHY:   Anyone scanning a ticket can check it against the database; the QR alone is never trusted.
   * WHERE: Ticket QR check; organizers use POST /events/:id/verify-ticket for full details.
   */
  router.get('/registrations/:code/verify', limiter(config, 60), async (req, res) => {
    res.json(await publicVerify(param(req, 'code')));
  });

  /**
   * WHAT:  API: GET /public/events/:slug -> full public bundle (event, organization, landingPage, formSchema, tickets, registrationEligibility).
   * WHY:   The public event page in one request.
   * WHERE: pages/public/public-event.ts
   */
  router.get('/events/:slug', async (req, res) => {
    res.json(await getPublicEvent(param(req, 'slug')));
  });

  /**
   * WHAT:  API: GET /public/registrations/:code -> { confirmation } (masked e-mail, no private answers).
   * WHY:   Success page after registering.
   * WHERE: pages/public/registration-success.ts
   */
  router.get('/registrations/:code', limiter(config, 60), async (req, res) => {
    // The QR link must point at the app the visitor is using; only known app origins are accepted.
    const asked = typeof req.query.origin === 'string' ? req.query.origin.replace(/\/+$/, '') : '';
    const appUrl = [config.publicAppUrl, ...config.corsOrigins].includes(asked) ? asked : config.publicAppUrl;
    res.json({ confirmation: await getConfirmation(param(req, 'code'), appUrl) });
  });

  /**
   * WHAT:  API: POST /public/events/:slug/registrations. Registers a visitor: validates answers against the form, takes a seat atomically, e-mails a confirmation in the background.
   * WHY:   Core public action; prevents overbooking and duplicate e-mails.
   * WHERE: public-event.ts submit
   */
  router.post('/events/:slug/registrations', limiter(config, 30), async (req, res) => {
    const body = s.registration.parse(req.body);
    const { event, form } = await getPublicEvent(param(req, 'slug')) as any;
    const fields = form?.fields ?? [];
    const fieldFor = (test: (key: string, label: string) => boolean) => fields.find((f: any) => test(f.fieldKey.toLowerCase(), f.label.toLowerCase()));
    const nameField = fieldFor((key, label) => key === 'name' || key.includes('full_name') || label === 'name' || label.includes('full name'));
    const emailField = fieldFor((key, label) => key === 'email' || key.includes('email') || label.includes('email'));
    const phoneField = fieldFor((key, label) => key === 'phone' || key.includes('phone') || label.includes('phone'));
    // Contact details sent directly (API clients) fill the matching form fields when the answer is missing.
    const answers: Record<string, unknown> = { ...body.answers };
    for (const [field, direct] of [[nameField, body.name], [emailField, body.email], [phoneField, body.phone]] as const) {
      if (field && direct !== undefined && (answers[field.fieldKey] === undefined || answers[field.fieldKey] === '')) answers[field.fieldKey] = direct;
    }
    const name = nameField ? answers[nameField.fieldKey] : body.name;
    const email = emailField ? answers[emailField.fieldKey] : body.email;
    const phone = phoneField ? answers[phoneField.fieldKey] : body.phone;
    if (typeof name !== 'string' || !name.trim()) throw new AppError('INVALID', 'Add a required Name field to the registration form');
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('INVALID', 'Add a valid required Email field to the registration form');
    const registration = await register({ eventId: String(event._id), ticketCategoryId: body.ticketCategoryId, name, email, phone: typeof phone === 'string' ? phone : undefined, answers });

    // The registration is committed; an email problem must not fail this request.
    defer(sendConfirmation(sendMail, config.mailFrom, registration._id));

    res.status(201).json({ registrationId: registration.registrationCode, confirmation: {
      registrationCode: registration.registrationCode,
      eventName: event.name,
      ticketCategoryId: String(registration.ticketCategoryId),
      name: registration.participantName,
      email: registration.participantEmail,
      registeredAt: registration.registeredAt,
    } });
  });
  return router;
}
