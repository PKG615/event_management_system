import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connect, disconnect } from '../src/db.js';
import { createCloudinaryStorage } from '../src/services/storage.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

// Event creation flow as the Angular screens drive it: upload -> create -> page builder -> form -> tickets -> public page.
let server: MongoMemoryReplSet;
let app: ReturnType<typeof createApp>;
const realFetch = globalThis.fetch;
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
const api = '/api/v1';
let n = 0;

before(async () => {
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    const name = String((init.body as FormData).get('public_id'));
    return new Response(JSON.stringify({ secure_url: `https://res.cloudinary.com/demo/image/upload/v1/eventforge/${name}.png` }), { status: 200 });
  }) as typeof fetch;
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connect(server.getUri('flow'));
  for (const m of Object.values(mongoose.models)) await m.init();
  const config = loadConfig({ JWT_SECRET: 'x'.repeat(40), RATE_LIMIT: 'off', EMAIL_OTP_ENABLED: 'false', STORAGE: 'cloudinary', CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: '1', CLOUDINARY_API_SECRET: 's' });
  app = createApp({ config, sendMail: async () => undefined, storage: createCloudinaryStorage('demo', '1', 's') });
});
after(async () => { globalThis.fetch = realFetch; await disconnect(); await server.stop(); });

async function signup() {
  const res = await request(app).post(`${api}/auth/signup`).send({ name: 'Org', email: `flow${++n}@example.com`, password: 'password123' }).expect(201);
  return { Authorization: `Bearer ${res.body.token}` };
}
const eventBody = (extra: object = {}) => ({
  name: 'Launch Day', description: 'A long enough description', category: 'Conference', eventDate: new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 10),
  startTime: '09:00', endTime: '17:00', venueOrLocation: 'Noida', mode: 'offline', organizerDetails: 'Team', contactInformation: 'a@b.co',
  bannerUrl: '/assets/images/banner-summit.svg', eventLogoUrl: '/assets/images/logo-default.svg', promoVideoUrl: '', galleryUrls: [], maxRegistrations: 40, ...extra,
});

test('Cloudinary upload, create + publish, and the public pages show the event', async () => {
  const auth = await signup();
  const up = await request(app).post(`${api}/uploads`).set(auth).attach('file', PNG, { filename: 'b.png', contentType: 'image/png' }).expect(201);
  assert.match(up.body.url, /^https:\/\/res\.cloudinary\.com\/demo\//);

  const created = await request(app).post(`${api}/events`).set(auth).send(eventBody({ bannerUrl: up.body.url, galleryUrls: [up.body.url], publish: true })).expect(201);
  assert.equal(created.body.publishWarning, undefined);
  assert.equal(created.body.event.publicationStatus, 'published');
  assert.ok(created.body.event.id);

  const list = await request(app).get(`${api}/public/events`).expect(200);
  assert.ok(list.body.events.some((e: any) => e.id === created.body.event.id && e.bannerUrl === up.body.url));

  const page = (await request(app).get(`${api}/public/events/${created.body.event.slug}`).expect(200)).body;
  assert.equal(page.event.bannerUrl, up.body.url);
  assert.equal(page.tickets.length, 1);
  assert.ok(page.tickets[0].id && page.tickets[0].available);
});

test('publish failure keeps the saved event and reports why', async () => {
  const auth = await signup();
  const res = await request(app).post(`${api}/events`).set(auth).send(eventBody({ bannerUrl: '', publish: true })).expect(201);
  assert.match(res.body.publishWarning, /banner/);
  assert.equal(res.body.event.publicationStatus, 'draft');
});

test('page builder, form builder, tickets, participants and analytics use the screens\' shapes', async () => {
  const auth = await signup();
  const { event } = (await request(app).post(`${api}/events`).set(auth).send(eventBody({ publish: true })).expect(201)).body;
  const base = `${api}/events/${event.id}`;

  // landing page
  const ui = (await request(app).get(`${base}/landing-page`).set(auth).expect(200)).body.landingPage;
  assert.equal(ui.eventId, event.id);
  const config = { ...ui, heading: 'Big Launch', highlights: ['One', 'Two'], theme: { primaryColor: '#112233', backgroundStyle: 'soft', fontFamily: 'Outfit', buttonStyle: 'sharp' }, sections: [
    { id: 'a', type: 'about', title: 'About', subtitle: 'Sub', content: 'Hello', imageUrl: '', order: 0, isVisible: true },
    { id: 'b', type: 'schedule', title: 'Agenda', subtitle: '', content: '', imageUrl: '', order: 1, isVisible: false, scheduleItems: [{ time: '10:00', title: 'Keynote', speaker: 'Ana', description: 'Opening' }] },
    { id: 'c', type: 'speakers', title: 'Speakers', subtitle: '', content: '', imageUrl: '', order: 2, isVisible: true, speakers: [{ name: 'Ana', role: 'CTO', bio: 'Hi', photoUrl: '' }] },
    { id: 'd', type: 'sponsors', title: 'Sponsors', subtitle: '', content: '', imageUrl: '', order: 3, isVisible: true, sponsors: [{ name: 'Acme', tier: 'Gold', websiteUrl: '' }] },
    { id: 'e', type: 'venue', title: 'Venue', subtitle: '', content: 'Hall', imageUrl: '', order: 4, isVisible: true, venueAddress: '1 Main St', venueNotes: 'Gate 2' },
    { id: 'f', type: 'faqs', title: 'FAQ', subtitle: '', content: '', imageUrl: '', order: 5, isVisible: true, faqs: [{ question: 'Q?', answer: 'A.' }] },
    { id: 'g', type: 'contact', title: 'Contact', subtitle: '', content: '', imageUrl: '', order: 6, isVisible: true, contactEmail: 'x@y.co', contactPhone: '', contactHours: '9-5' },
  ] };
  const saved = (await request(app).put(`${base}/landing-page`).set(auth).send(config).expect(200)).body.landingPage;
  assert.equal(saved.heading, 'Big Launch');
  assert.equal(saved.sections.length, 7); // hidden section is kept for the owner
  assert.equal(saved.sections[1].scheduleItems[0].speaker, 'Ana');
  assert.equal(saved.sections[3].sponsors[0].tier, 'Gold');
  assert.equal(saved.sections[4].venueAddress, '1 Main St');
  assert.equal(saved.theme.buttonStyle, 'sharp');
  const preview = (await request(app).post(`${base}/landing-page/preview`).set(auth).send(config).expect(200)).body.preview;
  assert.equal(preview.landingPage.heading, 'Big Launch');
  const publicPage = (await request(app).get(`${api}/public/events/${event.slug}`).expect(200)).body;
  assert.equal(publicPage.landingPage.sections.length, 6); // visitors never see the hidden one

  // registration form
  const fields = [
    { id: '1', key: 'full_name', label: 'Full name', type: 'short_text', required: true, order: 0, placeholder: 'Your name', options: [], validationRules: {} },
    { id: '2', key: 'email', label: 'Email', type: 'email', required: true, order: 1, placeholder: '', options: [], validationRules: {} },
    { id: '3', key: 'diet', label: 'Diet', type: 'dropdown', required: false, order: 2, placeholder: '', options: ['Veg', 'Non-veg'], validationRules: {} },
  ];
  const form = (await request(app).put(`${base}/registration-form`).set(auth).send({ fields }).expect(200)).body.formSchema;
  assert.deepEqual(form.fields.map((f: any) => f.key), ['full_name', 'email', 'diet']);
  assert.equal(form.fields[0].placeholder, 'Your name');
  await request(app).put(`${base}/registration-form`).set(auth).send({ fields: [{ ...fields[0], type: 'file_upload' }] }).expect(200); // file fields are supported
  await request(app).put(`${base}/registration-form`).set(auth).send({ fields }).expect(200);

  // tickets (the screen sends no dates)
  const t = (await request(app).post(`${base}/tickets`).set(auth).send({ name: 'VIP', description: 'Front row', quantity: 5 }).expect(201)).body;
  assert.equal(t.ticket.name, 'VIP');
  assert.equal(t.ticket.description, 'Front row');
  assert.equal(t.tickets.length, 2);
  const patched = (await request(app).patch(`${base}/tickets/${t.ticket.id}`).set(auth).send({ name: 'VIP', description: 'Front row', quantity: 8 }).expect(200)).body;
  assert.equal(patched.ticket.quantity, 8);
  const cap = (await request(app).put(`${base}/capacity`).set(auth).send({ maxRegistrations: 50, registrationStartAt: null, registrationEndAt: null }).expect(200)).body;
  assert.equal(cap.event.maxRegistrations, 50);

  // public registration with the form's keys
  const ticketId = (await request(app).get(`${api}/public/events/${event.slug}`)).body.tickets[0].id;
  const reg = await request(app).post(`${api}/public/events/${event.slug}/registrations`).send({ ticketCategoryId: ticketId, answers: { full_name: 'Asha', email: 'asha@example.com', diet: 'Veg' } }).expect(201);
  assert.ok(reg.body.confirmation.registrationCode);

  const people = (await request(app).get(`${base}/participants`).set(auth).expect(200)).body.participants;
  assert.equal(people.length, 1);
  assert.equal(people[0].participantName, 'Asha');
  assert.ok(people[0].ticketCategoryName);
  const detail = (await request(app).get(`${base}/participants/${people[0].id}`).set(auth).expect(200)).body;
  assert.equal(detail.participant.answers.length, 3);
  assert.ok(Array.isArray(detail.emailLogs));
  const a = (await request(app).get(`${base}/analytics`).set(auth).expect(200)).body;
  assert.equal(a.analytics.totalRegistrations, 1);
  assert.ok(a.analytics.categoryCounts.length === 2 && a.analytics.registrationsOverTime.length === 1);
  assert.ok(a.event.id);

  // status actions
  assert.equal((await request(app).post(`${base}/close-registrations`).set(auth).expect(200)).body.event.registrationStatus, 'closed');
  assert.equal((await request(app).post(`${base}/reopen-registrations`).set(auth).expect(200)).body.event.registrationStatus, 'open');
  await request(app).post(`${api}/public/events/${event.slug}/report`).send({ reason: 'Looks suspicious', reporterEmail: 'r@example.com' }).expect(201);
  assert.equal((await request(app).post(`${base}/cancel`).set(auth).expect(200)).body.event.publicationStatus, 'cancelled');

  const dash = (await request(app).get(`${api}/dashboard/recent-registrations`).set(auth).expect(200)).body.registrations;
  assert.equal(dash[0].eventName, 'Launch Day');
  assert.ok((await request(app).get(`${api}/dashboard/events`).set(auth)).body.events[0].id);
});
