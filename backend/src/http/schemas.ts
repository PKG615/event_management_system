/**
 * FILE: Zod request validators for every endpoint.
 * Each schema is strict (unknown keys are rejected) so clients cannot sneak in fields such as organizationId or counters.
 * Used by: routes/*.ts via s.<schemaName>.parse(req.body).
 */
import { z } from 'zod';
import { FIELD_TYPES, SECTION_TYPES } from '../models/index.js';

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1);
const email = z.string().trim().max(254).pipe(z.email());
const password = z.string().min(8).max(72);
const phone = z.string().trim().regex(/^\+?[0-9 .()-]{7,24}$/, 'Enter a valid phone number');
const webUrl = z.url({ protocol: /^https?$/ }).max(2000);
// Rejects javascript:, data: and path tricks.
/**
 * WHAT:  Allowed image/media references: https URLs (Cloudinary, external), bundled /assets/images presets and own /uploads files.
 * WHY:   Rejects javascript:, data: and path-traversal values so only safe image sources are stored.
 * WHERE: Event banner/logo/gallery, landing page images, organization logo.
 */
const mediaUrl = z.union([
  webUrl,
  // Files shipped with the Angular app (e.g. the editor's preset banners/logos).
  z.string().regex(/^\/assets\/images\/[A-Za-z0-9][A-Za-z0-9._/-]*\.(png|jpe?g|webp|gif|svg)$/).refine((value) => !value.split('/').includes('..'), 'Invalid asset path'),
  // Organization-owned uploads served by the API.
  z.string().regex(/^\/uploads\/[a-f0-9-]+\.(png|jpg|webp)$/),
]);
const optionalMediaUrl = z.union([mediaUrl, z.literal('')]).transform((value) => value || undefined);
const videoUrl = z.url({ protocol: /^https$/ }).max(500).refine(
  (u) => { try { return ['youtube.com', 'www.youtube.com', 'youtu.be', 'vimeo.com', 'www.vimeo.com', 'loom.com', 'www.loom.com'].includes(new URL(u).hostname); } catch { return false; } },
  'Use a YouTube, Vimeo or Loom link');
/**
 * WHAT:  Optional promo video; empty string means "none". Only YouTube, Vimeo or Loom https links are allowed.
 * WHY:   The editor always sends an empty string when there is no video, so '' must be accepted (and parsed before the URL check).
 * WHERE: createEvent / updateEvent.
 */
const optionalVideoUrl = z.union([z.literal(''), videoUrl]).transform((value) => value || undefined);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');
const dateTime = z.iso.datetime({ offset: true }).transform((s) => new Date(s));
const rangeStart = z.union([dateTime, z.iso.date().transform((s) => new Date(`${s}T00:00:00.000Z`))]);
const rangeEnd = z.union([dateTime, z.iso.date().transform((s) => new Date(`${s}T23:59:59.999Z`))]);
const day = z.iso.date().transform((s) => new Date(s));
const count = z.number().int().min(1).max(1_000_000);
const objectId = z.string().regex(/^[a-f0-9]{24}$/i);

/**
 * WHAT:  Body of POST /auth/signup (organization registration).
 * WHY:   Validates name, e-mail, password (8-72 chars), optional phone/logo/description.
 * WHERE: routes/auth.ts
 */
export const signup = z.strictObject({
  name: required(120), email, password, phone: phone.optional(), logoUrl: z.union([mediaUrl, z.literal('')]).optional(), description: text(2000).optional(),
}).transform((v) => ({ ...v, logoUrl: v.logoUrl || undefined, email: v.email.toLowerCase() }));
/**
 * WHAT:  Body of POST /auth/login and /admin/auth/login.
 * WHY:   Only e-mail + password are accepted.
 * WHERE: routes/auth.ts, routes/admin.ts
 */
export const credentials = z.strictObject({ email: z.string().max(254), password: z.string().max(200) });
/**
 * WHAT:  Body of POST /auth/otp/verify: which account (e-mail), which channel and the 6-digit code.
 * WHY:   The person is not signed in yet, so the e-mail identifies the account. Wrong codes are counted per account.
 * WHERE: routes/auth.ts
 */
export const verifyOtp = z.strictObject({
  email: email.transform((v) => v.toLowerCase()),
  channel: z.enum(['email', 'phone']),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});
/**
 * WHAT:  Body of POST /auth/otp/resend.
 * WHY:   Asks for a fresh code for one channel.
 * WHERE: routes/auth.ts
 */
export const resendOtp = z.strictObject({ email: email.transform((v) => v.toLowerCase()), channel: z.enum(['email', 'phone']) });
/**
 * WHAT:  Body of PATCH /organizations/me (any subset of name, phone, description, logoUrl).
 * WHY:   Lets an organization edit its own profile only.
 * WHERE: routes/organization.ts
 */
export const profile = z.strictObject({
  name: required(120), phone, description: text(2000), logoUrl: mediaUrl,
}).partial();

/**
 * WHAT:  Body of PATCH /admin/organizations/:id: the admin can change every profile field and the verification flags.
 * WHY:   Platform admins manage any organization profile.
 * WHERE: routes/admin.ts
 */
export const adminUpdateOrganization = z.strictObject({
  name: required(120), email: email.transform((v) => v.toLowerCase()), phone: z.union([phone, z.literal('')]), description: text(2000),
  logoUrl: z.union([mediaUrl, z.literal('')]), emailVerified: z.boolean(), phoneVerified: z.boolean(),
}).partial();

/**
 * WHAT:  Shared field rules for creating and updating an event.
 * WHY:   One definition keeps create and update consistent.
 * WHERE: createEvent, updateEvent, adminCreateEvent.
 */
const eventFields = {
  name: required(200), description: required(10000), category: required(100), eventDate: day, startTime: time, endTime: time,
  venueOrLocation: required(500), mode: z.enum(['online', 'offline']), organizerDetails: required(2000),
  contactInformation: required(1000), bannerUrl: optionalMediaUrl, eventLogoUrl: optionalMediaUrl, maxRegistrations: count,
  galleryUrls: z.array(mediaUrl).max(10), promoVideoUrl: optionalVideoUrl,
};
/**
 * WHAT:  Body of POST /events (media and gallery optional).
 * WHY:   Required: name, description, category, date, times, venue, mode, organizer, contact, capacity.
 * WHERE: routes/events.ts
 */
export const createEvent = z.strictObject({
  ...eventFields,
  slug: z.string().trim().toLowerCase().max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use letters, numbers and hyphens').optional(),
}).partial({ bannerUrl: true, eventLogoUrl: true, galleryUrls: true, promoVideoUrl: true });
/**
 * WHAT:  createEvent plus an optional publish flag.
 * WHY:   "Publish immediately" checkbox in the Angular event editor.
 * WHERE: routes/events.ts POST /events
 */
export const createEventWithPublish = createEvent.extend({ publish: z.boolean().optional() });
/**
 * WHAT:  Body of PATCH /events/:id: any subset of event fields plus a custom slug.
 * WHY:   Edit screen sends only what changed.
 * WHERE: routes/events.ts
 */
export const updateEvent = z.strictObject({ ...eventFields, slug: z.string().trim().toLowerCase().max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use letters, numbers and hyphens') }).partial();
/**
 * WHAT:  Body of PATCH /events/:id/status.
 * WHY:   Publication / registration status changes with at least one field.
 * WHERE: routes/events.ts
 */
export const status = z.strictObject({
  publicationStatus: z.enum(['draft', 'published', 'unpublished']),
  registrationStatus: z.enum(['open', 'closed', 'ended']),
}).partial().refine((v) => Object.keys(v).length > 0, 'Nothing to change');

/**
 * WHAT:  Fields common to every landing-page section (heading, order, visibility, images, editor extras).
 * WHY:   All section types share them.
 * WHERE: section union below.
 */
const sectionBase = {
  heading: required(200), displayOrder: z.number().int().min(0), isVisible: z.boolean().optional(),
  mediaUrls: z.array(mediaUrl).max(10).optional(),
  extra: z.record(z.string(), z.string().max(2000)).optional(),
};
const list = <T extends z.ZodType>(item: T) => z.array(item).max(100);
/**
 * WHAT:  Content rule per section type (text for about/venue/contact, lists for schedule/speakers/sponsors/faqs).
 * WHY:   Each section type stores a different shape of content.
 * WHERE: landingPage schema.
 */
const contentFor: Record<(typeof SECTION_TYPES)[number], z.ZodType> = {
  about: text(10000), venue: text(5000), contact: text(5000), custom: text(10000),
  schedule: list(z.strictObject({ time: required(50), title: required(200), description: text(2000).optional(), speaker: text(200).optional() })),
  speakers: list(z.strictObject({ name: required(200), title: text(200).optional(), bio: text(2000).optional(), photoUrl: mediaUrl.optional() })),
  sponsors: list(z.strictObject({ name: required(200), logoUrl: mediaUrl.optional(), tier: text(100).optional(), websiteUrl: webUrl.optional() })),
  faqs: list(z.strictObject({ question: required(500), answer: required(5000) })),
};
const section = z.discriminatedUnion('sectionType', SECTION_TYPES.map((type) =>
  z.strictObject({ sectionType: z.literal(type), content: contentFor[type], ...sectionBase })) as any);

/**
 * WHAT:  Body of PUT /events/:id/landing-page (stored shape).
 * WHY:   Validates template, theme, highlights and up to 30 sections. The page builder's own shape is converted first by services/contract.ts.
 * WHERE: routes/events.ts
 */
export const landingPage = z.strictObject({
  headline: text(200), description: text(5000), highlights: z.array(required(200)).max(10), heroImageUrl: mediaUrl,
  templateKey: z.enum(['classic', 'modern', 'minimal']),
  themeSettings: z.strictObject({
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    fontFamily: z.string().regex(/^[A-Za-z0-9 ]{1,40}$/),
    appearance: z.enum(['light', 'dark']),
    backgroundStyle: z.enum(['light', 'soft', 'dark']),
    buttonStyle: z.enum(['rounded', 'sharp', 'soft']),
  }).partial(),
  sections: z.array(section).max(30),
}).partial();

/**
 * WHAT:  Body of PUT /events/:id/registration-form (stored shape).
 * WHY:   Validates up to 50 fields with key, label, type, options, placeholder and validation rules.
 * WHERE: routes/events.ts
 */
export const form = z.strictObject({
  fields: z.array(z.strictObject({
    fieldKey: z.string().regex(/^[a-z][a-z0-9_]{0,49}$/),
    label: required(200),
    fieldType: z.enum(FIELD_TYPES),
    isRequired: z.boolean().optional(),
    displayOrder: z.number().int().min(0),
    options: z.array(required(200)).max(100).refine((o) => new Set(o).size === o.length, 'Options must be unique').optional(),
    placeholder: text(200).optional(),
    validationRules: z.strictObject({ minLength: z.number().nullable().optional(), maxLength: z.number().nullable().optional(), minValue: z.number().nullable().optional(), maxValue: z.number().nullable().optional(), maxFileSizeMb: z.number().min(0.1).max(5).nullable().optional() }).optional(),
  })).max(50),
});

/**
 * WHAT:  Field rules for a ticket category.
 * WHY:   Shared by create and update.
 * WHERE: createTicket, updateTicket.
 */
const ticketFields = { name: required(100), description: text(500).optional(), quantity: count, registrationStartAt: dateTime, registrationEndAt: dateTime };
// The ticket screen sends no dates; they then default to the event's existing registration window.
/**
 * WHAT:  Body of POST /events/:id/tickets. Dates are optional.
 * WHY:   The ticket screen sends only name, description and quantity; dates then default to the event window.
 * WHERE: routes/events.ts
 */
export const createTicket = z.strictObject({ ...ticketFields, registrationStartAt: dateTime.optional(), registrationEndAt: dateTime.optional() });
/**
 * WHAT:  Body of PATCH /events/:id/tickets/:ticketId; every field optional.
 * WHY:   Organizers edit name, description or quantity without resending the rest.
 * WHERE: routes/events.ts -> services/events.ts updateTicket()
 */
export const updateTicket = z.strictObject(ticketFields).partial();
/**
 * WHAT:  Body of POST /public/events/:slug/report.
 * WHY:   Visitors can flag an event; it lands in the admin contact inbox.
 * WHERE: routes/public.ts
 */
export const reportEvent = z.strictObject({ reason: required(1000).min(5), reporterEmail: email, category: z.enum(['spam', 'inappropriate', 'misleading', 'fraud', 'other']).optional() });
/**
 * WHAT:  Body of PATCH /admin/reports/:id: new status (reviewing or dismissed) and an optional note.
 * WHY:   Admins move a report through the moderation queue.
 * WHERE: routes/admin.ts; called by admin-dashboard.ts reviewReport()
 */
export const reviewReport = z.strictObject({ status: z.enum(['reviewing', 'dismissed']), note: text(1000).optional() });
/**
 * WHAT:  Body of POST /events/:id/verify-ticket: the registration code read from the QR.
 * WHY:   Check-in staff confirm a ticket belongs to this event.
 * WHERE: routes/events.ts -> services/eventTools.ts verifyTicket(); event-manage.ts check-in card
 */
export const verifyTicket = z.strictObject({ code: required(40) });

/**
 * WHAT:  Body of public registration: ticketCategoryId + answers keyed by form field key.
 * WHY:   Answers are validated later against the event's own form (services/answers.ts).
 * WHERE: routes/public.ts
 */
export const registration = z.strictObject({
  // A malformed id is reported as INVALID_TICKET by the registration service, so it is not rejected here.
  ticketCategoryId: z.string().max(50), answers: z.record(z.string().max(50), z.unknown()).default({}),
  // Optional direct contact fields for API clients; the web form sends them inside `answers` instead.
  name: required(120).optional(), email: email.optional(), phone: z.string().trim().max(30).optional(),
});
/**
 * WHAT:  Body of POST /admin/events (admin creates an event for an organization).
 * WHY:   Adds organizationId, first ticket and an optional immediate publish.
 * WHERE: routes/admin.ts
 */
export const adminCreateEvent = z.strictObject({
  organizationId: objectId, ...createEvent.shape,
  ticketName: required(100).default('General Admission'), ticketQuantity: count.default(100),
  registrationStartAt: dateTime, registrationEndAt: dateTime, publish: z.boolean().default(false),
});
/**
 * WHAT:  Query string of the participant list and CSV export (search, ticket, date range, paging).
 * WHY:   Same filters for list and export keep both consistent.
 * WHERE: routes/events.ts
 */
export const participantQuery = z.object({
  search: z.string().max(100).optional(),
  ticketCategoryId: objectId.optional(),
  status: z.enum(['confirmed', 'cancelled']).optional(),
  from: rangeStart.optional(),
  to: rangeEnd.optional(),
  page: z.coerce.number().int().min(1).max(100000).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});
/**
 * WHAT:  Query string with page and limit for admin lists.
 * WHY:   Keeps list endpoints bounded.
 * WHERE: routes/admin.ts
 */
export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
/**
 * WHAT:  Body with a required reason (1000 chars max).
 * WHY:   Every take-down or restore is written to the audit log with a reason.
 * WHERE: routes/admin.ts (event take-down and restore)
 */
export const adminReason = z.strictObject({ reason: required(1000) });

/**
 * WHAT:  Query ?period=upcoming|past for the dashboard event list.
 * WHY:   Switches between future and finished events.
 * WHERE: routes/organization.ts GET /dashboard/events
 */
export const period = z.object({ period: z.enum(['upcoming', 'past']).default('upcoming') });
/**
 * WHAT:  Body of PUT /events/:id/capacity.
 * WHY:   Change max seats and/or the registration window for all tickets.
 * WHERE: routes/events.ts
 */
export const capacity = z.strictObject({
  maxRegistrations: count, registrationStartAt: dateTime, registrationEndAt: dateTime,
}).partial().refine((v) => Object.keys(v).length > 0, 'Nothing to change');
/**
 * WHAT:  Query ?format=csv for the participant export.
 * WHY:   Only CSV is supported; rejects anything else early.
 * WHERE: routes/events.ts GET /events/:id/participants/export
 */
export const exportQuery = z.object({ format: z.literal('csv').default('csv') });
/**
 * WHAT:  Body to activate or deactivate an organization, with a reason.
 * WHY:   A deactivated organization cannot log in; the reason is audited.
 * WHERE: routes/admin.ts PATCH /admin/organizations/:id/status
 */
export const adminOrgStatus = z.strictObject({ status: z.enum(['active', 'deactivated']), reason: required(1000) });

/**
 * WHAT:  Body of the public contact form.
 * WHY:   Name, e-mail, subject and message (min 10 characters).
 * WHERE: routes/public.ts
 */
export const contactMessage = z.strictObject({
  name: required(120),
  email: z.string().trim().max(254).pipe(z.email()).transform((v) => v.toLowerCase()),
  subject: required(160),
  message: required(5000).min(10),
});
/**
 * WHAT:  Body to mark a contact message read, replied or archived.
 * WHY:   Admin inbox triage.
 * WHERE: routes/admin.ts PATCH /admin/contact-messages/:id/status
 */
export const contactMessageStatus = z.strictObject({ status: z.enum(['read', 'replied', 'archived']) });
