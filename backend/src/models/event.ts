/**
 * FILE: Event model: details, media URLs, publication/registration status, capacity and registeredCount. slug is the public URL and unique.
 */
import { Schema, model, type InferSchemaType } from 'mongoose';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const schema = new Schema(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    eventDate: { type: Date, required: true },
    startTime: { type: String, required: true, match: TIME },
    endTime: { type: String, required: true, match: TIME },
    venueOrLocation: { type: String, required: true, trim: true, maxlength: 500 },
    mode: { type: String, enum: ['online', 'offline'], required: true },
    organizerDetails: { type: String, required: true, trim: true, maxlength: 2000 },
    contactInformation: { type: String, required: true, trim: true, maxlength: 1000 },
    bannerUrl: String,
    eventLogoUrl: String,
    galleryUrls: { type: [String], validate: [(v: string[]) => v.length <= 10, 'At most 10 images'] }, // Bonus
    promoVideoUrl: String, // Bonus
    slug: { type: String, required: true, unique: true, lowercase: true, match: /^[a-z0-9]+(-[a-z0-9]+)*$/ },
    publicationStatus: { type: String, enum: ['draft', 'published', 'unpublished', 'taken_down'], default: 'draft' },
    registrationStatus: { type: String, enum: ['open', 'closed', 'ended'], default: 'open' },
    maxRegistrations: {
      type: Number, required: true, min: 1,
      validate: { validator: Number.isInteger, message: 'maxRegistrations must be a whole number' },
    },
    registeredCount: { type: Number, default: 0, min: 0 },
    cancelledAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

schema.pre('validate', function () {
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    this.invalidate('endTime', 'endTime must be after startTime');
  }
});

// Also serves plain organizationId lookups (index prefix).
schema.index({ organizationId: 1, deletedAt: 1, createdAt: -1 });

export type EventDoc = InferSchemaType<typeof schema>;
/**
 * WHAT:  Mongoose model for events (details, slug, publication and registration status, capacity).
 * WHY:   Central record every other collection points at.
 * WHERE: services/events.ts, registrations.ts, dashboard.ts, admin.ts and most routes
 */
export const Event = model('Event', schema);
