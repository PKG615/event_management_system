/**
 * FILE: Image upload logic shared by the upload endpoint and signup: type detection, storing, ownership checks and cleanup.
 */
import { randomUUID } from 'node:crypto';
import { trusted } from 'mongoose';
import { Event, LandingPage, Organization, Registration, Upload } from '../models/index.js';
import { AppError } from '../errors.js';
import type { Storage } from './storage.js';

// The type is decided from the file's own bytes, not from its name or the client's header.
/**
 * WHAT:  Detects PNG/JPEG/WebP from the first bytes of the file.
 * WHY:   Never trust file names or the browser's Content-Type.
 * WHERE: saveImage().
 */
function detect(b: Buffer, allowPdf = false) {
  if (allowPdf && b.toString('ascii', 0, 5) === '%PDF-') return { ext: 'pdf', mime: 'application/pdf' };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}

/**
 * WHAT:  Validates the image bytes, stores them through the active provider and records an Upload row.
 * WHY:   The Upload row proves who owns a URL (see assertOwnMedia) and lets cleanup find unused files.
 * WHERE: POST /uploads, POST /auth/signup.
 */
export async function saveImage(storage: Storage, orgId: string, buffer: Buffer) {
  const type = detect(buffer);
  if (!type) throw new AppError('INVALID', 'Only PNG, JPEG or WebP images are allowed');
  let url: string;
  try {
    url = await storage.save(`${randomUUID()}.${type.ext}`, buffer, type.mime);
  } catch (error) {
    const reason = (error as Error).message;
    console.error('Upload failed:', reason);
    // Provider errors (wrong Cloudinary cloud name/key, no network) are safe to show and make setup mistakes obvious.
    throw new AppError('UPLOAD_FAILED', /^Cloudinary/.test(reason) ? `Image storage error - ${reason}` : 'The file could not be stored');
  }
  await Upload.create({ organizationId: orgId, url, mimeType: type.mime, size: buffer.length, publicId: cloudinaryPublicId(url) });
  return { url };
}

/** The Cloudinary public id inside a delivery URL (".../image/upload/v123/folder/id.png" -> "folder/id"), or undefined. */
export function cloudinaryPublicId(url: string): string | undefined {
  const match = /\/image\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?$/i.exec(url);
  return match ? decodeURIComponent(match[1]) : undefined;
}

/**
 * WHAT:  Stores a file uploaded by a visitor into a registration form field (PNG/JPEG/WebP image or PDF, limited size).
 * WHY:   The file is saved under the event's organization and tied to the event, so only the organizer can see it and
 *        it can only be attached to a registration of this event.
 * WHERE: POST /public/events/:slug/uploads.
 */
export async function saveRegistrationFile(
  storage: Storage, input: { orgId: string; eventId: string; buffer: Buffer; originalName?: string; maxBytes: number },
) {
  if (input.buffer.length > input.maxBytes) throw new AppError('INVALID', `File is too large. Maximum size is ${Math.round(input.maxBytes / 1024 / 1024 * 10) / 10} MB.`);
  const type = detect(input.buffer, true);
  if (!type) throw new AppError('INVALID', 'Only PNG, JPEG, WebP images or PDF files are allowed');
  let url: string;
  try {
    url = await storage.save(`${randomUUID()}.${type.ext}`, input.buffer, type.mime);
  } catch (error) {
    const reason = (error as Error).message;
    console.error('Registration file upload failed:', reason);
    throw new AppError('UPLOAD_FAILED', /^Cloudinary/.test(reason) ? `File storage error - ${reason}` : 'The file could not be stored');
  }
  const name = (input.originalName ?? `file.${type.ext}`).replace(/[^\w.\- ]+/g, '_').slice(0, 100);
  await Upload.create({
    organizationId: input.orgId, eventId: input.eventId, kind: 'registration_file', url, mimeType: type.mime,
    size: input.buffer.length, originalName: name, publicId: cloudinaryPublicId(url),
  });
  return { url, name, size: input.buffer.length, mimeType: type.mime };
}

/**
 * WHAT:  Checks the files a visitor attached and returns the trusted { url, name, size, mimeType } for each file field.
 * WHY:   A file answer is only accepted when it points to an unused upload made for this very event and field limits hold,
 *        so file fields cannot bypass the normal registration rules.
 * WHERE: register() before the answers are built.
 */
export async function verifyFileAnswers(
  eventId: string, fields: { fieldKey: string; fieldType: string; label: string; validationRules?: any }[], answers: Record<string, unknown>,
) {
  const files: Record<string, { url: string; name: string; size: number; mimeType: string }> = {};
  for (const field of fields.filter((f) => f.fieldType === 'file_upload')) {
    const raw: any = answers[field.fieldKey];
    const url = typeof raw === 'string' ? raw : typeof raw?.url === 'string' ? raw.url : undefined;
    if (!url) continue;
    const upload = await Upload.findOne({ url, kind: 'registration_file', eventId }).lean();
    if (!upload) throw new AppError('INVALID', `Upload "${field.label}" again: the file was not found`);
    const limitMb = field.validationRules?.maxFileSizeMb;
    if (typeof limitMb === 'number' && upload.size > limitMb * 1024 * 1024) throw new AppError('INVALID', `"${field.label}" must be smaller than ${limitMb} MB`);
    if (await Registration.exists({ 'answers.value.url': url })) throw new AppError('INVALID', `"${field.label}" file was already used`);
    files[field.fieldKey] = { url, name: upload.originalName ?? 'file', size: upload.size, mimeType: upload.mimeType };
  }
  return files;
}

/** True when any organization, event, page or registration still refers to this uploaded URL. */
async function isMediaUsed(url: string) {
  return Boolean(
    (await Organization.exists({ logoUrl: url })) ||
    (await Event.exists({ $or: [{ bannerUrl: url }, { eventLogoUrl: url }, { galleryUrls: url }] })) ||
    (await LandingPage.exists({
      $or: [{ heroImageUrl: url }, { 'sections.mediaUrls': url }, { 'sections.content.photoUrl': url }, { 'sections.content.logoUrl': url }],
    })) ||
    (await Registration.exists({ 'answers.value.url': url })),
  );
}

/**
 * WHAT:  Deletes uploaded images (from Cloudinary/GridFS/disk and the Upload table) that no record uses any more.
 * WHY:   Replacing a banner or removing a gallery image must not leave orphaned files behind.
 * WHERE: PATCH /events/:id, PUT landing-page and PATCH /organizations/me after the new value is saved.
 */
export async function releaseUnusedMedia(storage: Storage, orgId: string, urls: (string | null | undefined)[]) {
  const list = [...new Set(urls.filter((u): u is string => !!u))];
  let removed = 0;
  for (const url of list) {
    const upload = await Upload.findOne({ url, organizationId: orgId, kind: 'image' }).lean();
    if (!upload || (await isMediaUsed(url))) continue;
    await storage.remove(url).catch((error) => console.error('Could not delete media:', (error as Error).message));
    await Upload.deleteOne({ _id: upload._id });
    removed++;
  }
  return removed;
}

/** Our own uploads must belong to the caller. Other external http(s) links are allowed as they are. */
/**
 * WHAT:  Rejects media URLs that belong to another organization or are unknown /uploads files.
 * WHY:   Stops an organization from linking someone else's private uploads.
 * WHERE: Event, profile and landing page routes before saving.
 */
export async function assertOwnMedia(orgId: string, urls: (string | undefined)[]) {
  const list = [...new Set(urls.filter((u): u is string => !!u))];
  if (!list.length) return;
  const known = await Upload.find({ url: trusted({ $in: list }) }).select('url organizationId').lean();
  const foreign = known.some((k) => String(k.organizationId) !== String(orgId));
  const unknownLocal = list.some((u) => u.startsWith('/uploads/') && !known.some((k) => k.url === u));
  if (foreign || unknownLocal) throw new AppError('INVALID', 'Unknown media reference');
}

/** Removes files older than a day that nothing refers to. */
/**
 * WHAT:  Deletes uploads older than a day that no event, page or logo uses.
 * WHY:   Abandoned uploads would otherwise accumulate in Cloudinary/GridFS.
 * WHERE: server.ts timer, routes/cron.ts.
 */
export async function cleanupOrphans(storage: Storage, olderThanMs = 86_400_000) {
  const candidates = await Upload.find({ createdAt: trusted({ $lt: new Date(Date.now() - olderThanMs) }) }).lean();
  let removed = 0;
  for (const { _id, url } of candidates) {
    if (await isMediaUsed(url)) continue;
    await storage.remove(url);
    await Upload.deleteOne({ _id });
    removed++;
  }
  return removed;
}
