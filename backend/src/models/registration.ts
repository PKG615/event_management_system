/**
 * FILE: Registration model: one participant per ticket with answer snapshot and confirmation-email state.
 */
import { Schema, model, type InferSchemaType } from 'mongoose';
import { FIELD_TYPES } from './registrationForm.js';

// Snapshot of the field at submission time, so later form edits never change history.
const answer = new Schema(
  {
    fieldId: { type: Schema.Types.ObjectId, required: true },
    fieldKey: { type: String, required: true },
    fieldLabel: { type: String, required: true },
    fieldType: { type: String, enum: FIELD_TYPES, required: true },
    value: { type: Schema.Types.Mixed, required: true }, // string | number | string[] | Date | { url, name, size, mimeType } for files
  },
  { _id: false },
);

const schema = new Schema(
  {
    registrationCode: { type: String, required: true, unique: true, immutable: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, immutable: true },
    ticketCategoryId: { type: Schema.Types.ObjectId, ref: 'TicketCategory', required: true, immutable: true },
    participantName: { type: String, required: true, trim: true, maxlength: 120 },
    participantEmail: { type: String, required: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    participantPhone: { type: String, trim: true, match: /^\+?[0-9 ()-]{7,20}$/ },
    formVersion: { type: Number, required: true },
    answers: [answer],
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
    confirmation: {
      status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
      attempts: { type: Number, default: 0 },
      nextAttemptAt: { type: Date, default: Date.now },
      lastError: String,
    },
    registeredAt: { type: Date, default: Date.now, immutable: true },
  },
  { timestamps: true },
);

schema.index({ eventId: 1, registeredAt: -1 });
schema.index({ 'confirmation.status': 1, 'confirmation.nextAttemptAt': 1 });
schema.index({ ticketCategoryId: 1 });
schema.index({ registeredAt: -1 });
schema.index({ eventId: 1, participantName: 1 });
schema.index({ eventId: 1, participantEmail: 1 });
// One active registration per email per event. Cancelling frees the email again.
schema.index({ eventId: 1, participantEmail: 1 }, { unique: true, partialFilterExpression: { status: 'confirmed' }, name: 'one_active_per_email' });
schema.index({ eventId: 1, participantPhone: 1 });

export type RegistrationDoc = InferSchemaType<typeof schema>;
/**
 * WHAT:  Mongoose model for one participant registration (code, answers, ticket, e-mail delivery state).
 * WHY:   Source for participants, CSV, QR ticket and confirmation e-mails.
 * WHERE: services/registrations.ts, notifications.ts, eventTools.ts, exportCsv.ts
 */
export const Registration = model('Registration', schema);
