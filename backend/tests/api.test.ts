import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connect, disconnect } from '../src/db.js';
import { createLocalStorage } from '../src/services/storage.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { createAdmin } from '../src/services/auth.js';
import { retryPending, sendConfirmation } from '../src/services/notifications.js';
import { cleanupOrphans } from '../src/services/uploads.js';
import { Registration } from '../src/models/index.js';

let server: MongoMemoryReplSet;
let app: ReturnType<typeof createApp>;
let uploadDir: string;
const sent: { to: string; text: string }[] = [];
let mailDown = false;
const sendMail = async (mail: { to: string; text: string }) => {
  if (mailDown) throw new Error('SMTP down');
  sent.push(mail);
};
const day = 86_400_000;
const basics = {
  description: 'About', category: 'Tech', venueOrLocation: 'Noida', organizerDetails: 'Org', contactInformation: 'a@b.co',
  bannerUrl: 'https://example.com/b.png', eventLogoUrl: 'https://example.com/l.png',
};
let n = 0;

before(async () => {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connect(server.getUri('api'));
  for (const m of Object.values(mongoose.models)) await m.init();
  uploadDir = await mkdtemp(path.join(tmpdir(), 'up-'));
  const config = loadConfig({ JWT_SECRET: 'x'.repeat(40), UPLOAD_DIR: uploadDir, RATE_LIMIT: 'off', EMAIL_OTP_ENABLED: 'false' });
  app = createApp({ config, sendMail, storage: createLocalStorage(uploadDir) });
});
after(async () => { await disconnect(); await server.stop(); await rm(uploadDir, { recursive: true, force: true }); });

async function signup() {
  const email = `org${++n}@example.com`;
  const res = await request(app).post('/api/v1/auth/signup').send({ name: 'Org', email, password: 'password123' }).expect(201);
  assert.ok(!JSON.stringify(res.body).includes('password'));
  const auth = { Authorization: `Bearer ${res.body.token}` };
  return { auth, email, id: res.body.organization._id as string };
}

async function publishedEvent({ capacity = 50, quantity = 50, daysAhead = 9 } = {}) {
  const org = await signup();
  // Responses are wrapped ({ event }, { ticket, tickets }) and use `id`; keep `_id` so the tests below read naturally.
  const created = (await request(app).post('/api/v1/events').set(org.auth).send({
    ...basics, name: 'Dev Day', mode: 'online', eventDate: new Date(Date.now() + daysAhead * day).toISOString().slice(0, 10),
    startTime: '10:00', endTime: '12:00', maxRegistrations: capacity,
  }).expect(201)).body.event;
  const event = { ...created, _id: created.id };
  const base = `/api/v1/events/${event._id}`;
  const madeTicket = (await request(app).post(`${base}/tickets`).set(org.auth).send({
    name: 'General', quantity,
    registrationStartAt: new Date(Date.now() - day).toISOString(), registrationEndAt: new Date(Date.now() + day).toISOString(),
  }).expect(201)).body.ticket;
  const ticket = { ...madeTicket, _id: madeTicket.id };
  await request(app).patch(`${base}/status`).set(org.auth).send({ publicationStatus: 'published' }).expect(200);
  const register = (extra: object = {}) => request(app).post(`/api/v1/public/events/${event.slug}/registrations`)
    .send({ ticketCategoryId: ticket._id, name: 'Asha', email: `asha${++n}@example.com`, ...extra });
  return { ...org, event, base, ticket, register };
}

test('event editor accepts preset asset URLs, empty optional video and galleryUrls', async () => {
  const org = await signup();
  const response = await request(app).post('/api/v1/events').set(org.auth).send({
    name: 'Preset Asset Event', description: 'A valid event description', category: 'Conference',
    eventDate: new Date(Date.now() + 5 * day).toISOString().slice(0, 10),
    startTime: '10:00', endTime: '12:00', venueOrLocation: 'Delhi', mode: 'offline',
    organizerDetails: 'EventForge', contactInformation: 'events@example.com', maxRegistrations: 100,
    bannerUrl: '/assets/images/event_banner_techfest_1796802224911.jpg',
    eventLogoUrl: '/assets/images/org_logo_summit_1796802226203.jpg',
    promoVideoUrl: '', galleryUrls: [],
  }).expect(201);
  assert.ok(response.body.event.id);
  assert.equal(response.body.event.bannerUrl, '/assets/images/event_banner_techfest_1796802224911.jpg');
  assert.deepEqual(response.body.event.galleryImages, []);
});

test('authentication: login, logout revokes the token, errors are consistent', async () => {
  const org = await signup();
  await request(app).get('/api/v1/events').expect(401);
  await request(app).get('/api/v1/events').set({ Authorization: 'Bearer junk' }).expect(401);
  const bad = await request(app).post('/api/v1/auth/login').send({ email: org.email, password: 'nope-nope' }).expect(401);
  assert.equal(bad.body.error.code, 'UNAUTHENTICATED');
  await request(app).post('/api/v1/auth/login').send({ email: { $ne: null }, password: 'x' }).expect(400);
  await request(app).post('/api/v1/auth/login').send({ email: org.email, password: 'password123' }).expect(200);
  await request(app).post('/api/v1/auth/logout').set(org.auth).expect(204);
  await request(app).get('/api/v1/events').set(org.auth).expect(401);
  const broken = await request(app).post('/api/v1/auth/login').type('json').send('{bad').expect(400);
  assert.ok(!JSON.stringify(broken.body).includes('at '));
});

test('every private event route rejects another organization', async () => {
  const s = await publishedEvent();
  const reg = await s.register().expect(201);
  const row = await Registration.findOne({ registrationCode: reg.body.registrationId }).orFail();
  const other = await signup();
  const t = `${s.base}/tickets/${s.ticket._id}`;
  const p = `${s.base}/participants/${row.id}`;
  const calls: [('get' | 'post' | 'put' | 'patch' | 'delete'), string, object?][] = [
    ['get', s.base], ['patch', s.base, { name: 'x' }], ['delete', s.base],
    ['patch', `${s.base}/status`, { publicationStatus: 'draft' }], ['post', `${s.base}/cancel`], ['get', `${s.base}/preview`], ['get', `${s.base}/analytics`], ['post', `${s.base}/publish`], ['post', `${s.base}/unpublish`],
    ['post', `${s.base}/close-registrations`], ['put', `${s.base}/capacity`, { maxRegistrations: 5 }],
    ['post', `${s.base}/landing-page/preview`, {}], ['post', `${s.base}/registration-form/validate`, { fields: [] }],
    ['get', `${s.base}/landing-page`], ['put', `${s.base}/landing-page`, { sections: [] }],
    ['get', `${s.base}/registration-form`], ['put', `${s.base}/registration-form`, { fields: [] }],
    ['get', `${s.base}/tickets`], ['patch', t, { quantity: 1 }], ['delete', t],
    ['get', `${s.base}/participants`], ['get', `${s.base}/participants/export?format=csv`], ['get', p], ['post', `${p}/cancel`],
  ];
  for (const [method, url, body] of calls) {
    const res = await request(app)[method](url).set(other.auth).send(body);
    assert.equal(res.status, 404, `${method} ${url} gave ${res.status}`);
  }
  assert.equal((await request(app).get('/api/v1/dashboard/summary').set(other.auth)).body.summary.totalEvents, 0);
  await request(app).patch(s.base).set(s.auth).send({ organizationId: other.id }).expect(400);
});

test('landing page: validated, ordered, previewable before publishing', async () => {
  const s = await publishedEvent();
  await request(app).patch(`${s.base}/status`).set(s.auth).send({ publicationStatus: 'draft' }).expect(200);
  const put = (sections: object[]) => request(app).put(`${s.base}/landing-page`).set(s.auth).send({ sections });
  await put([{ sectionType: 'faqs', heading: 'FAQ', displayOrder: 0, content: 'not a list' }]).expect(400);
  await put([{ sectionType: 'popup', heading: 'x', displayOrder: 0, content: '' }]).expect(400);
  await put([{ sectionType: 'sponsors', heading: 'S', displayOrder: 0, content: [{ name: 'A', websiteUrl: 'javascript:alert(1)' }] }]).expect(400);
  await put([
    { sectionType: 'faqs', heading: 'Second', displayOrder: 1, content: [{ question: 'q', answer: 'a' }] },
    { sectionType: 'about', heading: 'First', displayOrder: 0, content: 'hello' },
    { sectionType: 'custom', heading: 'Hidden', displayOrder: 2, content: 'x', isVisible: false },
  ]).expect(200);
  await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(404);
  await s.register().expect(404);
  const preview = await request(app).get(`${s.base}/preview`).set(s.auth).expect(200);
  // The owner preview keeps hidden sections so the page builder never loses them; visitors only get visible ones.
  assert.deepEqual(preview.body.page.sections.map((x: any) => x.heading), ['First', 'Second', 'Hidden']);
});

test('registration: dynamic fields, error codes, email, participants and CSV', async () => {
  const s = await publishedEvent({ quantity: 2 });
  await request(app).put(`${s.base}/registration-form`).set(s.auth).send({
    fields: [{ fieldKey: 'city', label: 'City', fieldType: 'short_text', isRequired: true, displayOrder: 0 }],
  }).expect(200);
  assert.equal((await s.register().expect(400)).body.error.code, 'INVALID');
  assert.equal((await s.register({ ticketCategoryId: 'abc', answers: { city: 'Noida' } }).expect(400)).body.error.code, 'INVALID_TICKET');

  const before = sent.length;
  const first = await s.register({ answers: { city: 'Noida' } }).expect(201);
  const second = await s.register({ name: 'Ravi', email: 'ravi@example.com', answers: { city: 'Delhi' } }).expect(201);
  assert.notEqual(first.body.registrationId, second.body.registrationId);
  assert.equal((await s.register({ answers: { city: 'x' } }).expect(409)).body.error.code, 'SOLD_OUT');
  for (let i = 0; i < 50 && sent.length < before + 2; i++) await new Promise((r) => setTimeout(r, 50));
  assert.equal(sent.length, before + 2);
  assert.ok(sent.some((m) => m.text.includes(first.body.registrationId)));

  const found = await request(app).get(`${s.base}/participants?search=ravi&status=confirmed`).set(s.auth).expect(200);
  assert.equal(found.body.total, 1);
  const csv = await request(app).get(`${s.base}/participants/export?format=csv`).set(s.auth).expect(200);
  assert.match(csv.text, /City/);
  assert.match(csv.text, /Delhi/);
  await request(app).delete(`${s.base}/tickets/${s.ticket._id}`).set(s.auth).expect(409);
});

test('simultaneous HTTP registrations cannot overbook', async () => {
  const s = await publishedEvent({ capacity: 4 });
  const results = await Promise.all(Array.from({ length: 20 }, () => s.register()));
  assert.equal(results.filter((r) => r.status === 201).length, 4);
  assert.equal(results.filter((r) => r.status === 409).length, 16);
});

test('a failed email keeps the registration and is retried', async () => {
  const s = await publishedEvent();
  mailDown = true;
  const res = await s.register().expect(201);
  const find = () => Registration.findOne({ registrationCode: res.body.registrationId }).orFail();
  for (let i = 0; i < 50 && (await find()).confirmation!.status !== 'failed'; i++) await new Promise((r) => setTimeout(r, 50));
  assert.equal((await find()).confirmation!.status, 'failed');
  mailDown = false;
  const row = await find();
  assert.equal(await sendConfirmation(sendMail, 'a@b.c', row._id), false); // waits for backoff
  await Registration.updateOne({ _id: row._id }, { 'confirmation.nextAttemptAt': new Date(0) });
  await retryPending(sendMail, 'a@b.c');
  assert.equal((await find()).confirmation!.status, 'sent');
});

test('close and cancel actions', async () => {
  const s = await publishedEvent();
  await request(app).patch(`${s.base}/status`).set(s.auth).send({ registrationStatus: 'closed' }).expect(200);
  await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(200);
  assert.equal((await s.register().expect(409)).body.error.code, 'CLOSED');
  await request(app).post(`${s.base}/cancel`).set(s.auth).expect(200);
  await request(app).patch(`${s.base}/status`).set(s.auth).send({ registrationStatus: 'open' }).expect(409);
  const page = await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(200);
  assert.ok(page.body.event.cancelledAt);
  const dup = await request(app).post('/api/v1/events').set(s.auth).send({
    ...basics, name: 'x', slug: s.event.slug, mode: 'online', eventDate: '2027-01-01', startTime: '10:00', endTime: '11:00', maxRegistrations: 1,
  }).expect(409);
  assert.equal(dup.body.error.code, 'SLUG_CONFLICT');
});

test('uploads: images only, owner-scoped, orphans removed', async () => {
  const a = await signup();
  const b = await signup();
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
  const send = (buf: Buffer, name: string) => request(app).post('/api/v1/uploads').set(a.auth).attach('file', buf, name);
  await send(Buffer.from('<svg onload=alert(1)>'), 'x.png').expect(400);
  await send(Buffer.alloc(3 * 1024 * 1024), 'big.png').expect(400);
  const used = (await send(png, 'logo.png').expect(201)).body.url;
  const orphan = (await send(png, 'unused.png').expect(201)).body.url;
  await request(app).patch('/api/v1/organizations/me').set(b.auth).send({ logoUrl: used }).expect(400);
  await request(app).patch('/api/v1/organizations/me').set(a.auth).send({ logoUrl: used }).expect(200);
  assert.equal(await cleanupOrphans(createLocalStorage(uploadDir), -1000), 1);
  await request(app).get(used).expect(200);
  await request(app).get(orphan).expect(404);
});

test('admin has separate privileges', async () => {
  const s = await publishedEvent();
  await createAdmin('root@example.com', 'a-long-admin-password');
  await request(app).get('/api/v1/admin/organizations').set(s.auth).expect(403);
  const { token } = (await request(app).post('/api/v1/admin/auth/login').send({ email: 'root@example.com', password: 'a-long-admin-password' }).expect(200)).body;
  const admin = { Authorization: `Bearer ${token}` };
  await request(app).get('/api/v1/events').set(admin).expect(403);
  const list = await request(app).get('/api/v1/admin/organizations').set(admin).expect(200);
  assert.ok(!JSON.stringify(list.body).includes('passwordHash'));
  await request(app).post(`/api/v1/admin/events/${s.event._id}/takedown`).set(admin).send({ reason: 'reported' }).expect(204);
  await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(404);
  await request(app).patch(`/api/v1/admin/organizations/${s.id}/status`).set(admin).send({ status: 'deactivated', reason: 'abuse' }).expect(204);
  await request(app).get('/api/v1/events').set(s.auth).expect(401);
});

test('duplicate submit: one active registration per email, freed by cancellation', async () => {
  const s = await publishedEvent();
  const email = 'same@example.com';
  await s.register({ email }).expect(201);
  const dup = await s.register({ email: 'SAME@example.com' }).expect(409);
  assert.equal(dup.body.error.code, 'CONFLICT');
  const rows = await Promise.all(Array.from({ length: 5 }, () => s.register({ email: 'race@example.com' })));
  assert.equal(rows.filter((r) => r.status === 201).length, 1);
  const stats = (await request(app).get(`${s.base}/analytics`).set(s.auth).expect(200)).body.analytics;
  assert.equal(stats.totalRegistrations, 2); // failed attempts released their seats
  const list = (await request(app).get(`${s.base}/participants?search=same@`).set(s.auth)).body.participants;
  await request(app).post(`${s.base}/participants/${list[0].id}/cancel`).set(s.auth).expect(204);
  await s.register({ email }).expect(201);
});

test('contract endpoints: me, dashboard, publish flow, capacity, analytics, confirmation', async () => {
  const s = await publishedEvent({ capacity: 10, quantity: 10 });
  const me = await request(app).get('/api/v1/auth/me').set(s.auth).expect(200);
  assert.equal(me.body.organization.email, s.email);
  assert.ok(!JSON.stringify(me.body).includes('passwordHash'));
  const reg = (await s.register().expect(201)).body;
  const summary = (await request(app).get('/api/v1/dashboard/summary').set(s.auth).expect(200)).body.summary;
  assert.deepEqual([summary.totalEvents, summary.activeEvents, summary.totalRegistrations], [1, 1, 1]);
  assert.equal((await request(app).get('/api/v1/dashboard/events?period=upcoming').set(s.auth)).body.events.length, 1);
  assert.equal((await request(app).get('/api/v1/dashboard/events?period=past').set(s.auth)).body.events.length, 0);
  assert.equal((await request(app).get('/api/v1/dashboard/recent-registrations').set(s.auth)).body.registrations.length, 1);

  const conf = (await request(app).get(`/api/v1/public/registrations/${reg.registrationId}`).expect(200)).body.confirmation;
  assert.match(conf.participantEmail, /^a\*\*\*@/);
  // The success page shows the visitor's own answers; the unguessable registration code is the access key. Phone is never exposed.
  assert.ok(!('phone' in conf) && !('participantPhone' in conf));
  await request(app).get('/api/v1/public/registrations/REG-0000000000000000').expect(404);

  await request(app).post(`${s.base}/unpublish`).set(s.auth).expect(200);
  await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(404);
  await request(app).post(`${s.base}/publish`).set(s.auth).expect(200);
  await request(app).post(`${s.base}/close-registrations`).set(s.auth).expect(200);
  await s.register().expect(409);
  await request(app).patch(`${s.base}/status`).set(s.auth).send({ registrationStatus: 'open' }).expect(200);

  await request(app).put(`${s.base}/capacity`).set(s.auth).send({ maxRegistrations: 0 }).expect(400);
  const cap = { maxRegistrations: 3, registrationStartAt: new Date(Date.now() - day).toISOString(), registrationEndAt: new Date(Date.now() + 5 * day).toISOString() };
  await request(app).put(`${s.base}/capacity`).set(s.auth).send(cap).expect(200);
  await request(app).put(`${s.base}/capacity`).set(s.auth).send({ registrationEndAt: new Date(Date.now() - 9 * day).toISOString() }).expect(400);
  const a = (await request(app).get(`${s.base}/analytics`).set(s.auth)).body.analytics;
  assert.deepEqual([a.totalRegistrations, a.maxRegistrations, a.seatsRemaining, a.categoryCounts[0].confirmedCount], [1, 3, 2, 1]);

  await request(app).post(`${s.base}/registration-form/validate`).set(s.auth)
    .send({ fields: [{ fieldKey: 'x', label: 'X', fieldType: 'dropdown', displayOrder: 0 }] }).expect(400);
  await request(app).post(`${s.base}/registration-form/validate`).set(s.auth)
    .send({ fields: [{ fieldKey: 'x', label: 'X', fieldType: 'short_text', displayOrder: 0 }] }).expect(200);
  const draft = await request(app).post(`${s.base}/landing-page/preview`).set(s.auth)
    .send({ sections: [{ sectionType: 'about', heading: 'Draft', displayOrder: 0, content: 'hi' }] }).expect(200);
  assert.equal(draft.body.page.sections[0].heading, 'Draft');
  assert.equal((await request(app).get(`${s.base}/landing-page`).set(s.auth)).body.landingPage.sections.length, 0); // not saved
});

test('admin panel: overview, totals, owners, status, deactivated organizations', async () => {
  const s = await publishedEvent();
  await s.register().expect(201);
  await createAdmin(`root${++n}@example.com`, 'a-long-admin-password').catch(() => {});
  const email = (await mongoose.models.PlatformAdmin.findOne().lean() as any).email;
  const { token } = (await request(app).post('/api/v1/admin/auth/login').send({ email, password: 'a-long-admin-password' }).expect(200)).body;
  const admin = { Authorization: `Bearer ${token}` };
  await request(app).get('/api/v1/admin/overview').set(s.auth).expect(403);
  await request(app).get('/api/v1/admin/analytics/registrations').set(s.auth).expect(403);
  await request(app).get('/api/v1/admin/overview').expect(401);
  await request(app).post('/api/v1/admin/auth/login').send({ email: s.email, password: 'password123' }).expect(401);
  const o = (await request(app).get('/api/v1/admin/overview').set(admin).expect(200)).body.overview;
  assert.ok(o.organizations >= 1 && o.events >= 1 && o.totalRegistrations >= 1);
  assert.ok((await request(app).get('/api/v1/admin/analytics/registrations').set(admin)).body.overview.topEvents.length >= 1);
  const evs = (await request(app).get('/api/v1/admin/events').set(admin).expect(200)).body;
  assert.ok(evs.items.every((e: any) => e.organization?.name));
  await request(app).patch(`/api/v1/admin/organizations/${s.id}/status`).set(admin).send({ status: 'banned', reason: 'x' }).expect(400);
  await request(app).patch(`/api/v1/admin/organizations/${s.id}/status`).set(admin).send({ status: 'deactivated' }).expect(400);
  await request(app).patch(`/api/v1/admin/organizations/${s.id}/status`).set(admin).send({ status: 'deactivated', reason: 'abuse' }).expect(204);
  await request(app).post('/api/v1/auth/login').send({ email: s.email, password: 'password123' }).expect(401); // login blocked
  await request(app).get(s.base).set(s.auth).expect(401); // existing token dead
  await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(404); // pages hidden
  await s.register().expect(404);
  await request(app).patch(`/api/v1/admin/organizations/${s.id}/status`).set(admin).send({ status: 'active', reason: 'appeal' }).expect(204);
  await request(app).post('/api/v1/auth/login').send({ email: s.email, password: 'password123' }).expect(200);
  await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(200);
  await request(app).post(`/api/v1/admin/events/${s.event._id}/takedown`).set(admin).send({ reason: 'reported' }).expect(204);
  assert.equal((await request(app).get(s.base).set(s.auth).expect(200)).body.event.publicationStatus, 'taken_down'); // organizer still sees it
  await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(404);
  await request(app).post(`/api/v1/admin/events/not-an-id/takedown`).set(admin).send({ reason: 'x' }).expect(404);
});

test('landing page extras and registration closing after the event date', async () => {
  const s = await publishedEvent();
  await request(app).put(`${s.base}/landing-page`).set(s.auth).send({
    headline: 'Join us', description: 'Two days of talks', highlights: ['Keynote', 'Workshops'], templateKey: 'modern',
  }).expect(200);
  const page = (await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(200)).body;
  assert.deepEqual([page.page.headline, page.page.highlights.length, page.tickets[0].available], ['Join us', 2, true]);
  await request(app).put(`${s.base}/landing-page`).set(s.auth).send({ heroImageUrl: '/uploads/not-mine.png' }).expect(400);
  await request(app).put(`${s.base}/landing-page`).set(s.auth).send({ highlights: Array(11).fill('x') }).expect(400);

  const past = await publishedEvent({ daysAhead: -3 });
  assert.equal((await past.register().expect(409)).body.error.code, 'CLOSED');
  const view = (await request(app).get(`/api/v1/public/events/${past.event.slug}`).expect(200)).body;
  assert.equal(view.tickets[0].available, false);
});

test('event creation rules: required fields, bonus media, publish checks', async () => {
  const org = await signup();
  const body = { ...basics, name: 'E', mode: 'offline', eventDate: '2030-01-01', startTime: '10:00', endTime: '11:00', maxRegistrations: 5 };
  const post = (extra: object) => request(app).post('/api/v1/events').set(org.auth).send({ ...body, ...extra });
  for (const field of ['description', 'category', 'venueOrLocation', 'organizerDetails', 'contactInformation', 'name']) {
    const res = await post({ [field]: '   ' }).expect(400);
    assert.equal(res.body.error.details[0].field, field);
  }
  await post({ mode: 'hybrid' }).expect(400);
  await post({ endTime: '09:00' }).expect(400);
  await post({ startTime: '25:00' }).expect(400);
  await post({ promoVideoUrl: 'https://evil.example.com/v' }).expect(400);
  await post({ promoVideoUrl: 'http://youtube.com/watch?v=1' }).expect(400);
  await post({ galleryUrls: Array(11).fill('https://example.com/a.png') }).expect(400);
  await post({ galleryUrls: ['/uploads/not-mine.png'] }).expect(400);
  const ok = (await post({ promoVideoUrl: 'https://youtu.be/abc', galleryUrls: ['https://example.com/a.png'] }).expect(201)).body.event;
  assert.equal(ok.publicationStatus, 'draft');
  assert.equal(ok.promoVideoUrl, 'https://youtu.be/abc');
  // a draft cannot be published without tickets, banner and logo
  const bare = (await post({ bannerUrl: undefined, eventLogoUrl: undefined }).expect(201)).body.event;
  const res = await request(app).post(`/api/v1/events/${bare.id}/publish`).set(org.auth).expect(400);
  assert.match(res.body.error.message, /banner.*logo.*ticket/);
});

test('availability reasons, filtered export and registrations over time', async () => {
  const s = await publishedEvent({ quantity: 2 });
  const soon = new Date(Date.now() + day).toISOString();
  await request(app).post(`${s.base}/tickets`).set(s.auth).send({ name: 'Later', quantity: 5, registrationStartAt: soon, registrationEndAt: new Date(Date.now() + 2 * day).toISOString() }).expect(201);
  await request(app).post(`${s.base}/tickets`).set(s.auth).send({ name: 'Old', quantity: 5, registrationStartAt: new Date(Date.now() - 3 * day).toISOString(), registrationEndAt: new Date(Date.now() - day).toISOString() }).expect(201);
  await s.register({ name: 'Asha One' }).expect(201);
  await s.register({ name: 'Ravi Two' }).expect(201);
  const view = (await request(app).get(`/api/v1/public/events/${s.event.slug}`).expect(200)).body;
  const state = Object.fromEntries(view.tickets.map((t: any) => [t.name, t.status]));
  assert.deepEqual(state, { General: 'sold_out', Later: 'not_open_yet', Old: 'ended' });

  const all = await request(app).get(`${s.base}/participants/export?format=csv`).set(s.auth).expect(200);
  const filtered = await request(app).get(`${s.base}/participants/export?format=csv&search=ravi`).set(s.auth).expect(200);
  assert.ok(all.text.includes('Asha One') && all.text.includes('Ravi Two'));
  assert.ok(filtered.text.includes('Ravi Two') && !filtered.text.includes('Asha One'));
  const today = new Date().toISOString().slice(0, 10);
  assert.equal((await request(app).get(`${s.base}/participants?from=${today}&to=${today}`).set(s.auth)).body.total, 2);
  assert.equal((await request(app).get(`${s.base}/participants?to=2000-01-01`).set(s.auth)).body.total, 0);
  const stats = (await request(app).get(`${s.base}/analytics`).set(s.auth)).body.analytics;
  assert.deepEqual(stats.overTime, [{ date: today, count: 2 }]);
});

test('token lifetime is configurable and validated', async () => {
  assert.throws(() => loadConfig({ JWT_SECRET: 'x'.repeat(40), TOKEN_TTL: 'forever' }), /TOKEN_TTL/);
  assert.throws(() => loadConfig({ JWT_SECRET: 'short' }), /JWT_SECRET/);
  const short = createApp({ config: loadConfig({ JWT_SECRET: 'x'.repeat(40), UPLOAD_DIR: uploadDir, RATE_LIMIT: 'off', EMAIL_OTP_ENABLED: 'false', TOKEN_TTL: '1s' }), sendMail, storage: createLocalStorage(uploadDir) });
  const res = await request(short).post('/api/v1/auth/signup').send({ name: 'T', email: `ttl${++n}@example.com`, password: 'password123' }).expect(201);
  const auth = { Authorization: `Bearer ${res.body.token}` };
  await request(short).get('/api/v1/auth/me').set(auth).expect(200);
  await new Promise((r) => setTimeout(r, 2100));
  await request(short).get('/api/v1/auth/me').set(auth).expect(401);
});

test('cron endpoint is disabled when no CRON_SECRET is configured', async () => {
  await request(app).get('/api/v1/cron/maintenance').expect(404);
});
