/**
 * FILE: Organization authentication endpoints, mounted at /api/v1/auth.
 * Used by the Angular signup and login pages and by the AuthStore session restore.
 */
import { Router } from 'express';
import multer from 'multer';
import * as s from '../http/schemas.js';
import { limiter, me, requireRole, type Context } from '../http/context.js';
import { issueToken, login, logout } from '../services/auth.js';
import { Organization, OtpChallenge } from '../models/index.js';
import { createOrganization } from '../services/organizations.js';
import { saveImage } from '../services/uploads.js';
import { AppError } from '../errors.js';
import { issueOtp, verificationStatus, verifyOtp, type OtpDeps } from '../services/otp.js';
import { createSmsSender } from '../services/sms.js';

/**
 * WHAT:  Router factory for signup, login, logout and "who am I".
 * WHY:   Groups every account-session endpoint of an organization in one place.
 * WHERE: app.ts -> v1.use('/auth').
 */
export function authRoutes({ config, storage, sendMail, sendSms }: Context) {
  const router = Router();
  const otp: OtpDeps = { config, sendMail, sendSms: sendSms ?? createSmsSender(config) };
  const otpLimit = limiter(config, 30);
  const SAFE = '-passwordHash -tokenVersion';
  /** Result of a signup/login that still needs codes: what the verify page needs, never the codes. */
  const pendingPayload = (email: string, channels: unknown, resendAfterSeconds: number) => ({ email, channels, resendAfterSeconds, emailDelivery: config.emailDelivery });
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
    const org = await createOrganization(input, { unverified: true });
    try {
      if (req.file) {
        const uploaded = await saveImage(storage, String(org._id), req.file.buffer);
        await Organization.updateOne({ _id: org._id }, { logoUrl: uploaded.url }, { runValidators: true });
      }
      const account = await Organization.findById(org._id).select(SAFE).lean();
      if (!account) throw new AppError('NOT_FOUND', 'Organization was created but could not be loaded');
      const status = verificationStatus(config, account);
      if (status.complete) {
        // No OTP channel is switched on: sign in immediately, as before.
        res.status(201).json({ token: issueToken(config.jwtSecret, 'organization', String(org._id), 0, config.tokenTtl), organization: account });
        return;
      }
      // No token yet. The person must enter the code(s) sent now.
      for (const c of status.channels.filter((c) => !c.verified)) await issueOtp(otp, account, c.channel);
      res.status(201).json({ verificationRequired: true, ...pendingPayload(account.email, status.channels, config.otp.resendCooldownSeconds) });
    } catch (error) {
      // Avoid leaving an account that the client believes failed to register.
      await Organization.findByIdAndDelete(org._id).catch(() => {});
      await OtpChallenge.deleteMany({ organizationId: org._id }).catch(() => {});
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
    const organization = await Organization.findOne({ email: email.trim().toLowerCase() }).select(SAFE).lean();
    const status = organization ? verificationStatus(config, organization) : null;
    if (organization && status && !status.complete) {
      // Password was right but the account is not verified: send fresh code(s) and tell the client to open the verify page.
      let resendAfterSeconds = config.otp.resendCooldownSeconds;
      for (const c of status.channels.filter((c) => !c.verified)) {
        try { resendAfterSeconds = (await issueOtp(otp, organization, c.channel)).resendAfterSeconds; } catch { /* the person can press "Resend" */ }
      }
      throw new AppError('NOT_VERIFIED', 'Verify your account to continue. We sent you a new code.', pendingPayload(organization.email, status.channels, resendAfterSeconds));
    }
    res.json({ token, organization });
  });
  /**
   * WHAT:  API: POST /auth/otp/verify { email, channel, code }. Checks one code. When every required channel is verified it returns { complete: true, token, organization }, otherwise { complete: false, channels }.
   * WHY:   The person is not signed in yet, so no token exists until the account is verified. Wrong codes are limited per code (5) and per IP.
   * WHERE: pages/auth/verify-otp.ts via AuthStore.verifyOtp()
   */
  router.post('/otp/verify', otpLimit, async (req, res) => {
    const { email, channel, code } = s.verifyOtp.parse(req.body);
    const found = await Organization.findOne({ email }).select(SAFE).lean();
    await verifyOtp(config, found && found.status !== 'deactivated' ? found : null, channel, code);
    const account = await Organization.findById(found!._id).select('-passwordHash').lean();
    const status = verificationStatus(config, account!);
    if (!status.complete) { res.json({ complete: false, channels: status.channels }); return; }
    const { tokenVersion, ...organization } = account!;
    res.json({ complete: true, token: issueToken(config.jwtSecret, 'organization', String(account!._id), tokenVersion ?? 0, config.tokenTtl), organization });
  });
  /**
   * WHAT:  API: POST /auth/otp/resend { email, channel }. Sends a new code if the account has that channel still unverified.
   * WHY:   Always answers the same way, so it cannot be used to find out which e-mails are registered. Cooldown (60 s) and an hourly cap apply.
   * WHERE: Resend button on pages/auth/verify-otp.ts
   */
  router.post('/otp/resend', otpLimit, async (req, res) => {
    const { email, channel } = s.resendOtp.parse(req.body);
    const account = await Organization.findOne({ email }).select(SAFE).lean();
    if (account && account.status !== 'deactivated' && verificationStatus(config, account).channels.some((c) => c.channel === channel && !c.verified)) {
// Awaited (not deferred): a mail failure must reach the person, and serverless hosts may stop background work.
      const result = await issueOtp(otp, account, channel);
      res.json({ resendAfterSeconds: result.resendAfterSeconds });
      return;
    }
    res.json({ resendAfterSeconds: config.otp.resendCooldownSeconds });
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
