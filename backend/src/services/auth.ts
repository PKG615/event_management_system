/**
 * FILE: Authentication core: password check, JWT issue/verify, logout (token revocation) and admin creation.
 */
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Organization, PlatformAdmin } from '../models/index.js';
import { AppError } from '../errors.js';

export type Role = 'organization' | 'admin';
/**
 * WHAT:  Picks the Organization or PlatformAdmin model for a role.
 * WHY:   Both roles share the same login logic.
 * WHERE: login, authenticate, logout.
 */
const modelFor = (role: Role) => (role === 'admin' ? PlatformAdmin : Organization) as typeof Organization;
// Compared against when the email is unknown, so timing does not reveal which emails exist.
/**
 * WHAT:  A throw-away bcrypt hash.
 * WHY:   Compared when the e-mail is unknown so response time does not reveal which e-mails exist.
 * WHERE: login().
 */
const DUMMY_HASH = bcrypt.hashSync('no-such-account', 12);

/**
 * WHAT:  Checks e-mail + password and returns a signed JWT.
 * WHY:   Same generic error for wrong e-mail, wrong password and deactivated account.
 * WHERE: routes/auth.ts, routes/admin.ts
 */
export async function login(secret: string, role: Role, email: string, password: string, ttl: TokenTtl = '8h') {
  const account: any = await modelFor(role).findOne({ email: email.trim().toLowerCase() })
    .select('+passwordHash').lean();
  const ok = await bcrypt.compare(password, account?.passwordHash ?? DUMMY_HASH);
  if (!account || !ok || account.status === 'deactivated') {
    throw new AppError('UNAUTHENTICATED', 'Wrong email or password');
  }
  return issueToken(secret, role, String(account._id), account.tokenVersion ?? 0, ttl);
}

export type TokenTtl = `${number}${'s' | 'm' | 'h' | 'd'}`;
/**
 * WHAT:  Signs a JWT (HS256) containing role and tokenVersion.
 * WHY:   tokenVersion lets logout invalidate all tokens at once.
 * WHERE: login(), signup route.
 */
export const issueToken = (secret: string, role: Role, id: string, version = 0, ttl: TokenTtl = '8h', extra: Record<string, unknown> = {}) =>
  jwt.sign({ ...extra, role, v: version }, secret, { algorithm: 'HS256', subject: id, expiresIn: ttl });

/** Verifies the token and re-checks the account, so logout and deactivation apply at once. */
/**
 * WHAT:  Verifies a Bearer token and re-loads the account.
 * WHY:   Checks role, deactivation and tokenVersion on every request.
 * WHERE: requireRole middleware.
 */
export async function authenticate(secret: string, role: Role, header: string | undefined): Promise<string> {
  const unauthenticated = new AppError('UNAUTHENTICATED', 'Sign in to continue');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
  let claims: jwt.JwtPayload;
  try {
    claims = jwt.verify(token, secret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
  } catch {
    throw unauthenticated;
  }
  if (claims.role !== role) throw new AppError('FORBIDDEN', 'You do not have access to this resource');
  const account: any = await modelFor(role).findById(claims.sub).lean();
  if (!account || account.status === 'deactivated' || (account.tokenVersion ?? 0) !== claims.v) throw unauthenticated;
  return String(account._id);
}

/** Signs out every session of this account. */
/**
 * WHAT:  Increments tokenVersion, signing the account out everywhere.
 * WHY:   Server-side session revocation.
 * WHERE: POST /auth/logout, /admin/auth/logout.
 */
export const logout = async (role: Role, id: string) => {
  await modelFor(role).updateOne({ _id: id }, { $inc: { tokenVersion: 1 } });
};

/**
 * WHAT:  Creates a platform admin with a bcrypt-hashed password (12+ chars).
 * WHY:   Admins are provisioned out-of-band, never through a public endpoint.
 * WHERE: scripts/create-admin.ts, scripts/seed.ts.
 */
export async function createAdmin(email: string, password: string) {
  if (password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new AppError('INVALID', 'Admin password must be 12 to 72 bytes long');
  }
  return PlatformAdmin.create({ email, passwordHash: await bcrypt.hash(password, 12) });
}
