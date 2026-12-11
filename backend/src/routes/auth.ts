/**
 * FILE: Organization authentication endpoints, mounted at /api/v1/auth.
 * Used by the Angular signup and login pages and by the AuthStore session restore.
 */
import { Router } from 'express';
import multer from 'multer';
import * as s from '../http/schemas.js';
import { limiter, me, requireRole, type Context } from '../http/context.js';
import { issueToken, login, logout } from '../services/auth.js';
import { Organization } from '../models/index.js';
import { createOrganization } from '../services/organizations.js';
import { saveImage } from '../services/uploads.js';
import { AppError } from '../errors.js';

/**
 * WHAT:  Router factory for signup, login, logout and "who am I".
 * WHY:   Groups every account-session endpoint of an organization in one place.
 * WHERE: app.ts -> v1.use('/auth').
 */
export function authRoutes({ config, storage }: Context) {
  const router = Router();
  const signupUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 10 } });
  const limit = limiter(config, 20);

  // Signup accepts the optional logo in the same multipart request, so a new
  // organization does not need an authenticated upload session before it exists.
  /**
   * WHAT:  API: POST /auth/signup (multipart: fields + optional "logo" image). Creates the organization, stores the logo and returns { token, organization }.
   * WHY:   The logo travels in the same request because a brand-new organization has no token yet to call /uploads. If the logo cannot be saved the new account is rolled back so the user is never half-registered.
   * WHERE: pages/auth/signup.ts via AuthStore.
   */
  router.post('/signup', limit, signupUpload.single('logo'), async (req, res) => {
    const input = s.signup.parse(req.body);
    const org = await createOrganization(input);
    try {
      if (req.file) {
        const uploaded = await saveImage(storage, String(org._id), req.file.buffer);
        const updated = await Organization.findByIdAndUpdate(org._id, { logoUrl: uploaded.url }, { new: true, runValidators: true })
          .select('-passwordHash -tokenVersion').lean();
        if (!updated) throw new AppError('NOT_FOUND', 'Organization was created but could not be loaded');
        res.status(201).json({ token: issueToken(config.jwtSecret, 'organization', String(org._id), 0, config.tokenTtl), organization: updated });
        return;
      }
      const { tokenVersion: _v, ...safe } = org;
      res.status(201).json({ token: issueToken(config.jwtSecret, 'organization', String(org._id), 0, config.tokenTtl), organization: safe });
    } catch (error) {
      // Avoid leaving an account that the client believes failed to register.
      await Organization.findByIdAndDelete(org._id).catch(() => {});
      throw error;
    }
  });
  /**
   * WHAT:  API: POST /auth/login. Verifies e-mail/password and returns { token, organization }.
   * WHY:   Rate limited (20 / 15 min) against password guessing; error text never reveals whether the e-mail exists.
   * WHERE: pages/auth/login.ts
   */
  router.post('/login', limit, async (req, res) => {
    const { email, password } = s.credentials.parse(req.body);
    const token = await login(config.jwtSecret, 'organization', email, password, config.tokenTtl);
    const organization = await Organization.findOne({ email: email.trim().toLowerCase() }).select('-passwordHash -tokenVersion').lean();
    res.json({ token, organization });
  });
  /**
   * WHAT:  API: POST /auth/logout. Bumps tokenVersion so every issued token of this organization stops working.
   * WHY:   Real logout (server-side revocation), not just deleting the token in the browser.
   * WHERE: AuthStore.logout()
   */
  router.post('/logout', requireRole(config, 'organization'), async (req, res) => {
    await logout('organization', me(req));
    res.status(204).end();
  });
  /**
   * WHAT:  API: GET /auth/me. Returns the signed-in organization (no password hash).
   * WHY:   Lets the app restore the session after a page refresh and detect expired/revoked tokens.
   * WHERE: AuthStore.ensureOrgSessionChecked(), guards.ts
   */
  router.get('/me', requireRole(config, 'organization'), async (req, res) => {
    res.json({ organization: await Organization.findById(me(req)).select('-passwordHash -tokenVersion').lean() });
  });
  return router;
}
