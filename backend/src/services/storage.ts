/**
 * FILE: Image storage providers behind one interface: local disk, MongoDB GridFS, Cloudinary and Vercel Blob.
 * config.storage (STORAGE in .env) decides which one runs; routes only talk to the Storage interface.
 */
import { createHash } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { del, put } from '@vercel/blob';
import mongoose from 'mongoose';
import type { Config } from '../config.js';

/**
 * WHAT:  Contract every storage provider implements: save(), remove() and optionally open().
 * WHY:   Lets routes and tests stay independent of where files live.
 * WHERE: createStorage(), services/uploads.ts, app.ts.
 */
export interface Storage {
  /** Stores the bytes and returns the URL to save (relative for local disk, https for Blob). */
  save(name: string, data: Buffer, mime: string): Promise<string>;
  remove(url: string): Promise<void>;
  /** Only for stores that keep files inside this app (MongoDB): opens a stored file so the app can serve it. */
  open?(name: string): Promise<{ stream: Readable; mime: string; size: number } | null>;
}

/**
 * WHAT:  Stores files on disk under UPLOAD_DIR and serves them at /uploads/<name>.
 * WHY:   Simplest option for local development.
 * WHERE: STORAGE=disk and tests.
 */
export function createLocalStorage(dir: string): Storage {
  return {
    async save(name, data) {
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, name), data, { flag: 'wx' });
      return `/uploads/${name}`;
    },
    async remove(url) {
      await unlink(path.join(dir, path.basename(url))).catch(() => {});
    },
  };
}

/**
 * MongoDB GridFS: files live in the same database as the rest of the data (collections `uploads.files` and
 * `uploads.chunks`), so they survive restarts, redeploys and serverless instances without any disk or extra service.
 * Served by the app itself at /uploads/<name>.
 */
/**
 * WHAT:  Stores files in MongoDB GridFS and streams them from /uploads/<name>.
 * WHY:   No extra service needed and files survive restarts.
 * WHERE: STORAGE=mongo (default).
 */
export function createMongoStorage(bucketName = 'uploads'): Storage {
  const bucket = () => {
    const db = mongoose.connection.db;
    if (!db) throw new Error('MongoDB is not connected');
    return new mongoose.mongo.GridFSBucket(db, { bucketName });
  };
  const find = (name: string) => bucket().find({ filename: name }, { limit: 1 }).next();
  return {
    async save(name, data, mime) {
      await new Promise<void>((resolve, reject) => {
        const stream = bucket().openUploadStream(name, { metadata: { mimeType: mime } });
        stream.once('error', reject);
        stream.once('finish', () => resolve());
        stream.end(data);
      });
      return `/uploads/${name}`;
    },
    async remove(url) {
      const file = await find(path.basename(url));
      if (file) await bucket().delete(file._id).catch(() => {});
    },
    async open(name) {
      const file = await find(path.basename(name));
      if (!file) return null;
      return {
        stream: bucket().openDownloadStream(file._id),
        mime: (file.metadata as { mimeType?: string } | undefined)?.mimeType ?? 'application/octet-stream',
        size: file.length,
      };
    },
  };
}


/** Cloudinary image storage. Credentials stay on the backend; uploads are signed server-side. */
/**
 * WHAT:  Uploads to Cloudinary with a server-side signed request and returns the secure https URL.
 * WHY:   Production-grade CDN images; the API secret stays on the backend and is never sent to the browser.
 * WHERE: STORAGE=cloudinary.
 */
export function createCloudinaryStorage(cloudName: string, apiKey: string, apiSecret: string, folder = 'eventforge'): Storage {
  const sign = (params: Record<string, string>) => {
    const canonical = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join('&');
    return createHash('sha1').update(`${canonical}${apiSecret}`).digest('hex');
  };
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image`;
  return {
    async save(name, data, mime) {
      const timestamp = String(Math.floor(Date.now() / 1000));
      const publicId = path.parse(name).name;
      const params = { folder, public_id: publicId, timestamp };
      const form = new FormData();
      const fileBytes = new Uint8Array(data.byteLength);
      fileBytes.set(data);
      form.set('file', new Blob([fileBytes.buffer as ArrayBuffer], { type: mime }), name);
      form.set('api_key', apiKey);
      form.set('timestamp', timestamp);
      form.set('folder', folder);
      form.set('public_id', publicId);
      form.set('signature', sign(params));
      let response: Response;
      try {
        response = await fetch(`${endpoint}/upload`, { method: 'POST', body: form, signal: AbortSignal.timeout(30_000) });
      } catch (error) {
        throw new Error(`Cloudinary is unreachable: ${(error as Error).message}`);
      }
      const payload = await response.json().catch(() => ({})) as { secure_url?: string; error?: { message?: string } };
      if (!response.ok || !payload.secure_url) {
        throw new Error(`Cloudinary: ${payload.error?.message || `upload failed (HTTP ${response.status})`}`);
      }
      return payload.secure_url;
    },
    async remove(url) {
      let publicId = '';
      try {
        const parsed = new URL(url);
        const marker = '/image/upload/';
        const index = parsed.pathname.indexOf(marker);
        if (index < 0) return;
        const assetPath = parsed.pathname.slice(index + marker.length).replace(/^v\d+\//, '');
        publicId = decodeURIComponent(assetPath.replace(/\.[^.]+$/, ''));
      } catch { return; }
      if (!publicId) return;
      const timestamp = String(Math.floor(Date.now() / 1000));
      const params = { public_id: publicId, timestamp };
      const form = new FormData();
      form.set('public_id', publicId);
      form.set('timestamp', timestamp);
      form.set('api_key', apiKey);
      form.set('signature', sign(params));
      await fetch(`${endpoint}/destroy`, { method: 'POST', body: form }).catch(() => undefined);
    },
  };
}

/** Checks the Cloudinary credentials once at startup so a wrong cloud name or key is obvious in the logs. */
/**
 * WHAT:  Pings Cloudinary with the configured credentials.
 * WHY:   Prints a clear warning at start-up when the cloud name/key/secret are wrong instead of failing on the first user upload.
 * WHERE: server.ts.
 */
export async function verifyCloudinary(cloudName: string, apiKey: string, apiSecret: string) {
  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/ping`, {
      headers: { Authorization: `Basic ${auth}` }, signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return { ok: true as const };
    const body = await response.json().catch(() => ({})) as { error?: { message?: string } };
    return { ok: false as const, reason: body.error?.message || `HTTP ${response.status}` };
  } catch (error) {
    return { ok: false as const, reason: (error as Error).message };
  }
}

/** Vercel Blob: durable public file storage that works from serverless functions. */
/**
 * WHAT:  Uploads to Vercel Blob (public URL).
 * WHY:   Works from serverless functions where local disk is not persistent.
 * WHERE: STORAGE=blob.
 */
export function createBlobStorage(token: string): Storage {
  return {
    async save(name, data, mime) {
      const blob = await put(`uploads/${name}`, data, { access: 'public', contentType: mime, token, addRandomSuffix: false });
      return blob.url;
    },
    async remove(url) {
      await del(url, { token }).catch(() => {});
    },
  };
}

/**
 * WHAT:  Factory that returns the provider chosen in config.
 * WHY:   Single switch point.
 * WHERE: server.ts, api/index.ts.
 */
export function createStorage(config: Config): Storage {
  if (config.storage === 'cloudinary') return createCloudinaryStorage(config.cloudinaryCloudName!, config.cloudinaryApiKey!, config.cloudinaryApiSecret!, config.cloudinaryFolder);
  if (config.storage === 'blob') return createBlobStorage(config.blobToken!);
  if (config.storage === 'disk') return createLocalStorage(config.uploadDir);
  return createMongoStorage();
}
