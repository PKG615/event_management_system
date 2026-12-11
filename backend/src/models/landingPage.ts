/**
 * FILE: Landing page model: one per event, with template, theme and ordered sections (content shape depends on section type).
 */
import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * WHAT:  Allowed landing-page section types.
 * WHY:   Validates the builder payload and the stored document.
 * WHERE: models/landingPage.ts, http/schemas.ts
 */
export const SECTION_TYPES = ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact', 'custom'] as const;

const section = new Schema({
  sectionType: { type: String, enum: SECTION_TYPES, required: true },
  heading: { type: String, required: true, trim: true, maxlength: 200 },
  content: Schema.Types.Mixed, // text, or a structured payload (speaker list, FAQ pairs, ...)
  displayOrder: { type: Number, required: true, min: 0 },
  isVisible: { type: Boolean, default: true },
  mediaUrls: [String],
  extra: Schema.Types.Mixed, // editor-only extras: subtitle, venue address, contact details
});

const schema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, unique: true, immutable: true },
    headline: { type: String, maxlength: 200 },
    description: { type: String, maxlength: 5000 },
    highlights: { type: [String], validate: [(v: string[]) => v.length <= 10, 'At most 10 highlights'] },
    heroImageUrl: String,
    templateKey: { type: String, required: true, default: 'classic' },
    themeSettings: {
      primaryColor: { type: String, default: '#2563eb' },
      fontFamily: { type: String, default: 'Inter' },
      appearance: { type: String, enum: ['light', 'dark'], default: 'light' },
      backgroundStyle: { type: String, enum: ['light', 'soft', 'dark'], default: 'light' },
      buttonStyle: { type: String, enum: ['rounded', 'sharp', 'soft'], default: 'rounded' },
    },
    sections: { type: [section], validate: [(v: unknown[]) => v.length <= 30, 'At most 30 sections'] },
  },
  { timestamps: true },
);

export type LandingPageDoc = InferSchemaType<typeof schema>;
/**
 * WHAT:  Mongoose model for the landing page (template, theme, sections) of one event.
 * WHY:   Public page and builder preview read the same document.
 * WHERE: services/events.ts, routes/events.ts, services/uploads.ts
 */
export const LandingPage = model('LandingPage', schema);
