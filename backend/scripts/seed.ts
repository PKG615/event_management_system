/**
 * FILE: CLI: fills a development database with demo organization, admin and events (`npm run db:seed`). Refuses to run in production.
 */
// Development data with fixed, documented test credentials. Refuses to run in production.
import * as db from '../src/index.js';
import { createAdmin } from '../src/services/auth.js';

if (process.env.NODE_ENV === 'production') throw new Error('Do not seed production');

/**
 * WHAT:  Login of the demo organization created by the seed script.
 * WHY:   Gives developers a ready account to sign in with.
 * WHERE: seed.ts (creating the org, final console output). Development only.
 */
export const DEMO = { email: 'demo@example.com', password: 'Demo@12345' };
/**
 * WHAT:  Login of the demo platform admin created by the seed script.
 * WHY:   Lets you open /admin/login without running admin:create first.
 * WHERE: seed.ts (creating the admin, final console output). Development only.
 */
export const ADMIN = { email: 'admin@example.com', password: 'Admin@123456789' };

await db.connect();
const day = 86_400_000;

let org = await db.Organization.findOne({ email: DEMO.email });
if (!org) {
  const made = await db.createOrganization({ name: 'Demo Organization', phone: '+91 98765 43210', description: 'Sample organizer', ...DEMO });
  org = await db.Organization.findById(made._id);
}
const orgId = String(org!._id);

if (!(await db.PlatformAdmin.exists({ email: ADMIN.email }))) await createAdmin(ADMIN.email, ADMIN.password);

if (!(await db.Event.exists({ slug: 'demo-tech-meetup' }))) {
  const event = await db.createEvent(orgId, {
    name: 'Demo Tech Meetup', slug: 'demo-tech-meetup', description: 'A one-day developer meetup.', category: 'Technology',
    mode: 'offline', venueOrLocation: 'Noida, Uttar Pradesh', organizerDetails: 'Demo Organization', contactInformation: 'demo@example.com',
    eventDate: new Date(Date.now() + 30 * day), startTime: '10:00', endTime: '17:00', maxRegistrations: 100,
    bannerUrl: 'https://example.com/banner.png', eventLogoUrl: 'https://example.com/logo.png',
  });
  const eventId = String(event._id);
  await db.updateLandingPage(orgId, eventId, {
    headline: 'Learn, build, connect', description: 'Talks and workshops.', highlights: ['Keynote', 'Workshops'],
    sections: [
      { sectionType: 'about', heading: 'About', displayOrder: 0, content: 'Join developers from the region.' },
      { sectionType: 'faqs', heading: 'FAQs', displayOrder: 1, content: [{ question: 'Is it free?', answer: 'Yes.' }] },
    ],
  });
  await db.updateForm(orgId, eventId, [
    { fieldKey: 'company', label: 'Company', fieldType: 'short_text', displayOrder: 0 },
    { fieldKey: 'tracks', label: 'Tracks', fieldType: 'checkbox', options: ['Web', 'Cloud'], isRequired: true, displayOrder: 1 },
  ]);
  const general = await db.createTicketCategory(orgId, eventId, {
    name: 'General', quantity: 80, registrationStartAt: new Date(), registrationEndAt: new Date(Date.now() + 29 * day),
  });
  await db.createTicketCategory(orgId, eventId, {
    name: 'Student Pass', quantity: 20, registrationStartAt: new Date(), registrationEndAt: new Date(Date.now() + 29 * day),
  });
  await db.setStatus(orgId, eventId, { publicationStatus: 'published' });
  await db.register({ eventId, ticketCategoryId: general.id, name: 'Asha Verma', email: 'asha@example.com', answers: { tracks: ['Web'] } });
}
console.log(`Organization: ${DEMO.email} / ${DEMO.password}\nAdmin: ${ADMIN.email} / ${ADMIN.password}\nPublic page slug: demo-tech-meetup`);
await db.disconnect();
