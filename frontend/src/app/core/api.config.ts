/**
 * FILE: API addresses and image-URL helpers.
 * API_ORIGIN comes from src/environments/environment.ts (dev: http://localhost:4000); production builds swap in environment.production.ts.
 * Used by: api.client.ts, auth.store.ts, auth.interceptor.ts.
 */
import { environment } from "../../environments/environment";

/** Backend origin, e.g. http://localhost:4000 */
/**
 * WHAT:  Backend origin without trailing slash.
 * WHY:   Single place to change where the backend runs.
 * WHERE: api.config.ts helpers, interceptor.
 */
export const API_ORIGIN = environment.apiUrl.replace(/\/+$/, "");

/** Base of every REST call, e.g. http://localhost:4000/api/v1 */
/**
 * WHAT:  Base URL of every REST call: <origin>/api/v1.
 * WHY:   Matches app.ts v1 router in the backend.
 * WHERE: ApiClient, AuthStore, authInterceptor.
 */
export const API_BASE = `${API_ORIGIN}/api/v1`;

/**
 * Uploaded files are stored by the backend as origin-relative paths ("/uploads/<file>") so the database
 * stays portable. The browser needs them absolute because the frontend is hosted on a different origin.
 */
/**
 * WHAT:  Turns a backend-relative "/uploads/x.png" into an absolute URL.
 * WHY:   The frontend is hosted on another origin than the API (local/GridFS/disk storage). Cloudinary URLs are already absolute and are returned unchanged.
 * WHERE: authInterceptor (every response).
 */
export function toAbsoluteAssetUrl(value: string): string {
  if (value.startsWith("/uploads/")) {
    return `${API_ORIGIN}${value}`;
  }
  return value;
}

/** Inverse of toAbsoluteAssetUrl: strip the API origin before sending a value back to the backend. */
/**
 * WHAT:  Reverse of toAbsoluteAssetUrl: strips the API origin before sending a URL back.
 * WHY:   The database stores portable relative paths, not host names.
 * WHERE: authInterceptor (every request body).
 */
export function toStoredAssetUrl(value: string): string {
  const prefix = `${API_ORIGIN}/uploads/`;
  if (value.startsWith(prefix)) {
    return value.slice(API_ORIGIN.length);
  }
  return value;
}

/** Rows seeded by older builds referenced /src/assets/..., which now lives under /assets/... on the frontend. */
/**
 * WHAT:  Rewrites old "/src/assets/..." paths to "/assets/...".
 * WHY:   Rows created by older builds still point at the old folder.
 * WHERE: authInterceptor (responses).
 */
export function normalizeLegacyAssetUrl(value: string): string {
  return value.startsWith("/src/assets/")
    ? value.replace("/src/assets/", "/assets/")
    : value;
}

/**
 * WHAT:  Applies a function to every string inside an object/array tree.
 * WHY:   Lets the interceptor convert all image URLs in a payload without knowing field names.
 * WHERE: authInterceptor.
 */
export function mapStringsDeep<T>(input: T, fn: (value: string) => string): T {
  if (typeof input === "string") {
    return fn(input) as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => mapStringsDeep(item, fn)) as unknown as T;
  }
  if (
    input !== null &&
    typeof input === "object" &&
    Object.getPrototypeOf(input) === Object.prototype
  ) {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      out[key] = mapStringsDeep(val, fn);
    }
    return out as T;
  }
  return input;
}
