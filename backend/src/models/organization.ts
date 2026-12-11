/**
 * FILE: Organization (account) model: login identity, profile and status. tokenVersion revokes tokens on logout.
 */
import { Schema, model, type InferSchemaType } from 'mongoose';

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    logoUrl: String,
    description: { type: String, maxlength: 2000 },
    status: { type: String, enum: ['active', 'deactivated'], default: 'active' },
    tokenVersion: { type: Number, default: 0 }, // bumped on logout to revoke tokens
  },
  { timestamps: true },
);

export type OrganizationDoc = InferSchemaType<typeof schema>;
/**
 * WHAT:  Mongoose model for organizations (email, bcrypt password hash, logo, status).
 * WHY:   Owner of events; all organizer APIs are scoped to it.
 * WHERE: services/auth.ts, organizations.ts, events.ts, admin.ts
 */
export const Organization = model('Organization', schema);
