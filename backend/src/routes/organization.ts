/**
 * FILE: Organization profile, dashboard and image upload endpoints, mounted at /api/v1.
 * Every route needs an organization token.
 */
import { Router } from 'express';
import multer from 'multer';
import * as s from '../http/schemas.js';
import { limiter, me, requireRole, type Context } from '../http/context.js';
import { Organization } from '../models/index.js';
import { AppError } from '../errors.js';
// import { assertOwnMedia, releaseUnusedMedia } from '../services/uploads.js';
import { assertOwnMedia, releaseUnusedMedia, saveImage } from '../services/uploads.js';
import * as dash from '../services/dashboard.js';

/** Mounted at /api/v1: each route carries its own auth check. */
/**
 * WHAT:  Router factory for profile, dashboard numbers and uploads.
 * WHY:   Each route carries its own auth middleware because these paths sit at the root of /api/v1.
 * WHERE: app.ts -> v1.use(organizationRoutes).
 */
export function organizationRoutes({ config, storage }: Context) {
  const router = Router();
  const auth = requireRole(config, 'organization');
  /**
   * WHAT:  Multer in-memory parser for one image (max 5 MB).
   * WHY:   Images are validated from their bytes and forwarded to storage (Cloudinary/GridFS/disk); nothing is written to a temp file.
   * WHERE: POST /uploads below.
   */
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5 } });

  /**
   * WHAT:  API: GET /organizations/me. Returns the profile of the signed-in organization.
   * WHY:   Organization profile page and publish checks (the org logo is a fallback for the event logo).
   * WHERE: pages/organization/organization-profile.ts
   */
  router.get('/organizations/me', auth, async (req, res) => {
    res.json({ organization: await Organization.findById(me(req)).select('-passwordHash -tokenVersion').lean() });
  });
  /**
   * WHAT:  API: PATCH /organizations/me. Updates name, phone, description or logoUrl.
   * WHY:   assertOwnMedia() makes sure a logo URL is an upload that belongs to this organization.
   * WHERE: pages/organization/organization-profile.ts
   */
  router.patch('/organizations/me', auth, async (req, res) => {
    const changes = s.profile.parse(req.body);
    await assertOwnMedia(me(req), [changes.logoUrl]);
    const previous = await Organization.findById(me(req)).select('logoUrl').lean();
    const organization = await Organization.findByIdAndUpdate(me(req), changes, { returnDocument: 'after', runValidators: true })
      .select('-passwordHash -tokenVersion').lean();
    if (changes.logoUrl !== undefined) await releaseUnusedMedia(storage, me(req), [previous?.logoUrl]);
    res.json({ organization });
  });
  /**
   * WHAT:  API: GET /dashboard/summary -> { summary: { totalEvents, activeEvents, totalRegistrations } }.
   * WHY:   Top cards on the dashboard.
   * WHERE: pages/dashboard/dashboard.ts
   */
  router.get('/dashboard/summary', auth, async (req, res) => { res.json({ summary: await dash.summary(me(req)) }); });
  /**
   * WHAT:  API: GET /dashboard/events?period=upcoming|past -> { events }.
   * WHY:   Lists the organization's upcoming or past events.
   * WHERE: pages/dashboard/dashboard.ts
   */
  router.get('/dashboard/events', auth, async (req, res) => {
    res.json({ events: await dash.eventsByPeriod(me(req), s.period.parse(req.query).period) });
  });
  /**
   * WHAT:  API: GET /dashboard/recent-registrations -> { registrations } (latest 10).
   * WHY:   "Recent activity" widget.
   * WHERE: pages/dashboard/dashboard.ts
   */
  router.get('/dashboard/recent-registrations', auth, async (req, res) => {
    res.json({ registrations: await dash.recentRegistrations(me(req)) });
  });
  /**
   * WHAT:  API: POST /uploads (multipart field "file"). Saves a PNG/JPEG/WebP and returns { url }.
   * WHY:   Used for event banner, event logo, gallery, speaker photos and organization logo. The URL is an https Cloudinary link when STORAGE=cloudinary.
   * WHERE: ApiClient.uploadImage() -> event-editor, page-builder, organization-profile.
   */
  router.post('/uploads', auth, limiter(config, 60), upload.single('file'), async (req, res) => {
    if (!req.file) throw new AppError('INVALID', 'Send the image in a multipart field named "file"');
    res.status(201).json(await saveImage(storage, me(req), req.file.buffer));
  });
  return router;
}
