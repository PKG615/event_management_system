/**
 * FILE: URL slug generation for event pages.
 */
import { randomBytes } from 'node:crypto';

/**
 * WHAT:  Builds a URL-safe slug from the event name plus 6 random hex characters.
 * WHY:   Random suffix avoids collisions between events with the same name; the slug becomes /event/<slug>.
 * WHERE: routes/events.ts POST /events, routes/admin.ts.
 */
export function generateSlug(name: string) {
  const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '');
  return `${base || 'event'}-${randomBytes(3).toString('hex')}`;
}
