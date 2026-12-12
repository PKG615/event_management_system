/**
 * FILE: PlatformAdmin (admin login) and AuditLog (record of every moderation action).
 */
import { Schema, model } from 'mongoose';

const adminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const auditSchema = new Schema(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'PlatformAdmin', required: true },
    action: { type: String, enum: ['event.take_down', 'event.restore', 'organization.deactivate', 'organization.activate', 'organization.update', 'organization.impersonate', 'report.review', 'report.dismiss', 'report.take_down'], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    reason: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditSchema.index({ targetId: 1, createdAt: -1 });

/**
 * WHAT:  Mongoose model for platform admins (separate from organizations).
 * WHY:   Admin login is isolated from organization login.
 * WHERE: services/auth.ts, routes/admin.ts, scripts/seed.ts, scripts/create-admin.ts
 */
export const PlatformAdmin = model('PlatformAdmin', adminSchema);
/**
 * WHAT:  Mongoose model for the moderation history (take-down, restore, report decisions).
 * WHY:   Every admin action is traceable.
 * WHERE: services/admin.ts, services/eventTools.ts, services/reports.ts
 */
export const AuditLog = model('AuditLog', auditSchema);
