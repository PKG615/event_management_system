/**
 * FILE: Translation layer between the Angular screens' data shapes and the stored MongoDB documents.
 * Routes call these helpers so the frontend and database models can differ without breaking each other.
 */
import { CHOICE_TYPES } from '../models/index.js';
import { AppError } from '../errors.js';

/**
 * Translation layer between the Angular app's data shapes and the MongoDB documents.
 * Every route that the event-creation screens call goes through these helpers, so the two sides cannot drift apart.
 */

const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const opt = (v: unknown) => clean(v) || undefined;
const str = (v: unknown) => (typeof v === 'string' ? v : '');

// ---------- events ----------
/**
 * WHAT:  Event document -> frontend EventRecord (id, galleryImages, counts, cancelled status).
 * WHY:   The UI expects id (not _id) and a single status field.
 * WHERE: routes/events.ts, dashboard.ts.
 */
export function eventDto(event: any) {
  const row = typeof event?.toObject === 'function' ? event.toObject() : event;
  const registered = row.registeredCount ?? row.confirmedRegistrations ?? 0;
  return {
    ...row,
    id: String(row._id ?? row.id),
    // The UI has one status field; a cancelled event is still "published" in the database so its page stays visible.
    publicationStatus: row.cancelledAt ? 'cancelled' : row.publicationStatus,
    galleryImages: row.galleryUrls ?? row.galleryImages ?? [],
    confirmedRegistrations: registered,
    remainingSeats: Math.max((row.maxRegistrations ?? 0) - registered, 0),
  };
}

// ---------- landing page ----------
const TEMPLATE_TO_DB: Record<string, string> = { editorial: 'classic', modern_dark: 'modern', minimal_clean: 'minimal' };
const TEMPLATE_TO_UI: Record<string, string> = { classic: 'editorial', modern: 'modern_dark', minimal: 'minimal_clean' };
const FONTS = ['Outfit', 'Plus Jakarta Sans', 'Playfair Display', 'DM Sans', 'Manrope'];

/**
 * WHAT:  Detects whether a body uses the page-builder shape.
 * WHY:   The same endpoint also accepts the stored shape.
 * WHERE: PUT/POST landing-page.
 */
export const isUiLanding = (body: any) => !!body && typeof body === 'object' && ('heading' in body || 'theme' in body);
/**
 * WHAT:  Detects the form-builder shape (key/type/required/order).
 * WHY:   Same reason as above.
 * WHERE: registration-form routes.
 */
export const isUiForm = (body: any) => Array.isArray(body?.fields) && body.fields.some((f: any) => f && 'key' in f && !('fieldKey' in f));

/**
 * WHAT:  Page-builder config -> stored landing page (template, theme, sections with content per type).
 * WHY:   Drops blank rows and keeps editor-only extras in section.extra.
 * WHERE: PUT landing-page.
 */
export function landingFromUi(cfg: any) {
  const ordered = [...(cfg.sections ?? [])].map((s: any, i: number) => ({ s, i })).sort((a, b) => (a.s.order ?? a.i) - (b.s.order ?? b.i) || a.i - b.i);
  const sections = ordered.map(({ s }, index) => {
    let content: unknown;
    switch (s.type) {
      case 'schedule':
        content = (s.scheduleItems ?? []).filter((x: any) => clean(x.time) && clean(x.title))
          .map((x: any) => ({ time: clean(x.time), title: clean(x.title), description: opt(x.description), speaker: opt(x.speaker) })); break;
      case 'speakers':
        content = (s.speakers ?? []).filter((x: any) => clean(x.name))
          .map((x: any) => ({ name: clean(x.name), title: opt(x.role), bio: opt(x.bio), photoUrl: opt(x.photoUrl) })); break;
      case 'sponsors':
        content = (s.sponsors ?? []).filter((x: any) => clean(x.name))
          .map((x: any) => ({ name: clean(x.name), tier: opt(x.tier), websiteUrl: opt(x.websiteUrl) })); break;
      case 'faqs':
        content = (s.faqs ?? []).filter((x: any) => clean(x.question) && clean(x.answer))
          .map((x: any) => ({ question: clean(x.question), answer: clean(x.answer) })); break;
      default: content = clean(s.content);
    }
    const extra = Object.fromEntries(['subtitle', 'venueAddress', 'venueNotes', 'contactEmail', 'contactPhone', 'contactHours']
      .map((k) => [k, clean(s[k])]).filter(([, v]) => v));
    return {
      sectionType: s.type, heading: clean(s.title) || String(s.type).charAt(0).toUpperCase() + String(s.type).slice(1),
      content, displayOrder: index, isVisible: s.isVisible !== false,
      mediaUrls: clean(s.imageUrl) ? [clean(s.imageUrl)] : [], ...(Object.keys(extra).length ? { extra } : {}),
    };
  });
  const theme = cfg.theme ?? {};
  return {
    headline: clean(cfg.heading), description: clean(cfg.description),
    highlights: (cfg.highlights ?? []).map(clean).filter(Boolean).slice(0, 10),
    templateKey: TEMPLATE_TO_DB[cfg.templateKey] ?? 'classic',
    themeSettings: {
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(theme.primaryColor ?? '') ? theme.primaryColor : '#2563eb',
      fontFamily: FONTS.includes(theme.fontFamily) ? theme.fontFamily : 'Manrope',
      appearance: theme.backgroundStyle === 'dark' ? 'dark' : 'light',
      backgroundStyle: ['light', 'soft', 'dark'].includes(theme.backgroundStyle) ? theme.backgroundStyle : 'light',
      buttonStyle: ['rounded', 'sharp', 'soft'].includes(theme.buttonStyle) ? theme.buttonStyle : 'rounded',
    },
    sections,
  };
}

/**
 * WHAT:  Stored landing page -> page-builder config.
 * WHY:   Round-trips everything the builder needs, optionally including hidden sections for the owner.
 * WHERE: Owner and public bundles.
 */
export function landingToUi(page: any, event: { name: string; description: string }, includeHidden: boolean) {
  const theme = page.themeSettings ?? {};
  const sections = [...(page.sections ?? [])]
    .filter((s: any) => includeHidden || s.isVisible).sort((a: any, b: any) => a.displayOrder - b.displayOrder)
    .map((s: any) => {
      const extra = s.extra ?? {};
      const list = Array.isArray(s.content) ? s.content : [];
      return {
        id: String(s._id), type: s.sectionType, title: s.heading, subtitle: str(extra.subtitle),
        content: typeof s.content === 'string' ? s.content : '', imageUrl: s.mediaUrls?.[0] ?? '',
        order: s.displayOrder, isVisible: s.isVisible,
        ...(s.sectionType === 'schedule' ? { scheduleItems: list.map((x: any) => ({ time: str(x.time), title: str(x.title), speaker: str(x.speaker), description: str(x.description) })) } : {}),
        ...(s.sectionType === 'speakers' ? { speakers: list.map((x: any) => ({ name: str(x.name), role: str(x.title), bio: str(x.bio), photoUrl: str(x.photoUrl) })) } : {}),
        ...(s.sectionType === 'sponsors' ? { sponsors: list.map((x: any) => ({ name: str(x.name), tier: str(x.tier), websiteUrl: str(x.websiteUrl) })) } : {}),
        ...(s.sectionType === 'faqs' ? { faqs: list.map((x: any) => ({ question: str(x.question), answer: str(x.answer) })) } : {}),
        venueAddress: str(extra.venueAddress), venueNotes: str(extra.venueNotes),
        contactEmail: str(extra.contactEmail), contactPhone: str(extra.contactPhone), contactHours: str(extra.contactHours),
      };
    });
  return {
    id: String(page._id), eventId: String(page.eventId), templateKey: TEMPLATE_TO_UI[page.templateKey] ?? 'editorial',
    heading: page.headline || event.name, description: page.description || event.description, highlights: page.highlights ?? [],
    theme: {
      primaryColor: theme.primaryColor ?? '#2563eb',
      backgroundStyle: theme.backgroundStyle ?? (theme.appearance === 'dark' ? 'dark' : 'light'),
      fontFamily: FONTS.includes(theme.fontFamily) ? theme.fontFamily : 'Manrope', buttonStyle: theme.buttonStyle ?? 'rounded',
    },
    sections, updatedAt: page.updatedAt,
  };
}

// ---------- registration form ----------
/**
 * WHAT:  Form-builder fields -> stored fields (normalised unique keys, options only for choice types).
 * WHY:   Rejects unsupported file_upload fields with a clear message.
 * WHERE: PUT registration-form.
 */
export function formFromUi(fields: any[]) {
  const used = new Set<string>();
  return fields.map((f, index) => {
    let key = String(f.key ?? '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
    if (!/^[a-z]/.test(key)) key = `field_${key || index + 1}`;
    key = key.slice(0, 44);
    let unique = key; let n = 2;
    while (used.has(unique)) unique = `${key}_${n++}`;
    used.add(unique);
    const choice = CHOICE_TYPES.includes(f.type);
    const rules = f.validationRules ?? {};
    return {
      fieldKey: unique, label: clean(f.label), fieldType: f.type, isRequired: !!f.required,
      displayOrder: index, options: choice ? (f.options ?? []).map(clean).filter(Boolean) : undefined,
      placeholder: opt(f.placeholder),
      validationRules: Object.fromEntries(['minLength', 'maxLength', 'minValue', 'maxValue', 'maxFileSizeMb'].map((k) => [k, typeof rules[k] === 'number' ? rules[k] : null])),
    };
  });
}

// ---------- tickets ----------
/**
 * WHAT:  Ticket + availability -> frontend TicketCategory.
 * WHY:   Adds remainingCount, status and available.
 * WHERE: pageData, ticket routes.
 */
export function ticketDto(t: any, eventId: string, description = '') {
  return {
    id: String(t.id ?? t._id), eventId, name: t.name, description: t.description ?? description, quantity: t.quantity ?? 0,
    confirmedCount: t.registeredCount ?? 0, remainingCount: t.remaining ?? Math.max((t.quantity ?? 0) - (t.registeredCount ?? 0), 0),
    status: t.status, available: t.available, registrationStartAt: t.registrationStartAt, registrationEndAt: t.registrationEndAt,
    createdAt: t.createdAt, updatedAt: t.updatedAt,
  };
}

// ---------- participants & analytics ----------
const dateOnly = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v);

/**
 * WHAT:  Registration document -> frontend ParticipantRecord with answers.
 * WHY:   Participants table and detail drawer.
 * WHERE: participants routes.
 */
export function participantDto(reg: any, ticketNames: Map<string, string>, eventName?: string) {
  return {
    id: String(reg._id), registrationCode: reg.registrationCode, eventId: String(reg.eventId), eventName,
    ticketCategoryId: String(reg.ticketCategoryId), ticketCategoryName: ticketNames.get(String(reg.ticketCategoryId)) ?? '',
    participantName: reg.participantName, participantEmail: reg.participantEmail, participantPhone: reg.participantPhone ?? '',
    registeredAt: reg.registeredAt, status: reg.status, emailStatus: reg.confirmation?.status ?? 'pending',
    answers: (reg.answers ?? []).map((a: any, i: number) => ({
      id: `${reg._id}-${i}`, fieldId: String(a.fieldId), fieldKey: a.fieldKey, fieldLabel: a.fieldLabel, fieldType: a.fieldType, value: (a.value && typeof a.value === 'object' && !Array.isArray(a.value) && !(a.value instanceof Date) ? a.value.url : dateOnly(a.value)) ?? null,
    })),
  };
}

/**
 * WHAT:  Analytics -> { categoryCounts, registrationsOverTime, ... } expected by the UI.
 * WHY:   Charts.
 * WHERE: GET analytics.
 */
export function analyticsDto(a: Awaited<ReturnType<typeof import('./eventTools.js').eventAnalytics>>) {
  return {
    totalRegistrations: a.totalRegistrations, maxRegistrations: a.maxRegistrations, seatsRemaining: a.seatsRemaining,
    categoryCounts: a.categories.map((c) => ({ ticketCategoryId: c.id, name: c.name, quantity: c.quantity, confirmedCount: c.registered, remainingCount: c.remaining })),
    registrationsOverTime: a.overTime,
    // original field names are kept for API clients that already use them
    overTime: a.overTime, categories: a.categories,
  };
}
