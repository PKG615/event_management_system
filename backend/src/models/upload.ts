/**
 * FILE: Upload model: ownership record of every stored image URL, used for authorisation and orphan cleanup.
 */
import { Schema, model } from 'mongoose';

const schema = new Schema(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    url: { type: String, required: true, unique: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    kind: { type: String, enum: ['image', 'registration_file'], default: 'image' },
    publicId: String, // Cloudinary public id, kept so the asset can be deleted later
    eventId: { type: Schema.Types.ObjectId, ref: 'Event' }, // set for registration files
    originalName: { type: String, maxlength: 200 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
schema.index({ createdAt: 1 });

/**
 * WHAT:  Mongoose model that tracks every uploaded file (owner, URL, Cloudinary public id, in-use flag).
 * WHY:   Lets the cron job delete unused images from Cloudinary.
 * WHERE: services/uploads.ts, services/answers.ts
 */
export const Upload = model('Upload', schema);
