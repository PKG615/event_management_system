/**
 * FILE: Ticket category model: name, description, quantity, registeredCount and registration window.
 */
import { Schema, model, type InferSchemaType } from 'mongoose';

const schema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    quantity: {
      type: Number, required: true, min: 1,
      validate: { validator: Number.isInteger, message: 'quantity must be a whole number' },
    },
    registeredCount: { type: Number, default: 0, min: 0 },
    registrationStartAt: { type: Date, required: true },
    registrationEndAt: { type: Date, required: true },
  },
  { timestamps: true },
);

schema.pre('validate', function () {
  if (this.registrationStartAt && this.registrationEndAt && this.registrationEndAt <= this.registrationStartAt) {
    this.invalidate('registrationEndAt', 'registrationEndAt must be after registrationStartAt');
  }
});

schema.index({ eventId: 1, name: 1 }, { unique: true });

export type TicketCategoryDoc = InferSchemaType<typeof schema>;
/**
 * WHAT:  Mongoose model for free ticket categories (quantity, confirmed count, sale window).
 * WHY:   Capacity is enforced per category.
 * WHERE: services/registrations.ts, events.ts, notifications.ts
 */
export const TicketCategory = model('TicketCategory', schema);
