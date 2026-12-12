/**
 * FILE: Organization account creation and credential verification helpers.
 */
import bcrypt from 'bcryptjs';
import { Organization } from '../models/index.js';
import { AppError } from '../errors.js';
import { pick } from './util.js';

/**
 * WHAT:  Validates the password, hashes it with bcrypt and creates the organization.
 * WHY:   Duplicate e-mail becomes a friendly CONFLICT error; the hash is never returned.
 * WHERE: routes/auth.ts signup, seed script.
 */
export async function createOrganization(input: {
  name: string; email: string; password: string; phone?: string; logoUrl?: string; description?: string;
}, options: { unverified?: boolean } = {}) {
  if (typeof input.password !== 'string' || input.password.length < 8 || Buffer.byteLength(input.password) > 72) {
    throw new AppError('INVALID', 'Password must be 8 to 72 bytes long');
  }
  try {
    const org = await Organization.create({
      ...pick(input, ['name', 'email', 'phone', 'logoUrl', 'description']),
      passwordHash: await bcrypt.hash(input.password, 12),
      // Public signup starts unverified; seed scripts and tests leave the flags unset, which counts as verified.
      ...(options.unverified ? { emailVerified: false, ...(input.phone ? { phoneVerified: false } : {}) } : {}),
    });
    const { passwordHash: _hidden, ...safe } = org.toObject();
    return safe;
  } catch (e: any) {
    if (e?.code === 11000) throw new AppError('CONFLICT', 'Email is already registered. If you never finished verifying it, sign in to continue.');
    throw e;
  }
}

/**
 * WHAT:  Returns { id, name } when e-mail/password are right and the account is active.
 * WHY:   Standalone helper for scripts/tests.
 * WHERE: scripts, tests.
 */
export async function verifyLogin(email: string, password: string) {
  if (typeof email !== 'string' || typeof password !== 'string') return null;
  const org = await Organization.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!org || org.status !== 'active' || !(await bcrypt.compare(password, org.passwordHash))) return null;
  return { id: org.id as string, name: org.name };
}
