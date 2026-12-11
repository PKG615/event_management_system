/**
 * FILE: Contact message model: public contact form messages and event reports shown in the admin inbox.
 */
import { Schema, model, type InferSchemaType } from 'mongoose';

const schema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  subject: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  status: { type: String, enum: ['new', 'read', 'replied', 'archived'], default: 'new' },
  ipHash: { type: String, select: false },
}, { timestamps: true });
schema.index({ status: 1, createdAt: -1 });
schema.index({ email: 1, createdAt: -1 });
export type ContactMessageDoc = InferSchemaType<typeof schema>;
/**
 * WHAT:  Mongoose model for messages sent through the public contact form.
 * WHY:   Stored in MongoDB so admins can read them in the inbox.
 * WHERE: routes/public.ts (create), routes/admin.ts (list, status)
 */
export const ContactMessage = model('ContactMessage', schema);
