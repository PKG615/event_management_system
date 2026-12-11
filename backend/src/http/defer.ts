/**
 * FILE: Runs work after the HTTP response has been sent.
 */
import { waitUntil } from '@vercel/functions';

/** Runs work after the response is sent. On Vercel, waitUntil keeps the function alive until it finishes. */
/**
 * WHAT:  Starts a promise in the background and swallows (logs) its errors.
 * WHY:   Sending a confirmation e-mail must not slow down or fail the registration response. On Vercel waitUntil keeps the function alive until the work is done.
 * WHERE: routes/public.ts after a successful registration.
 */
export function defer(work: Promise<unknown>) {
  const safe = work.catch((e) => console.error('Background task failed:', (e as Error)?.name));
  try {
    waitUntil(safe);
  } catch {
    // not running on Vercel: the promise simply continues
  }
}
