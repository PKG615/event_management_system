import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connect, disconnect } from '../src/db.js';
import { createCloudinaryStorage } from '../src/services/storage.js';
import { createAdmin } from '../src/services/auth.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { EventReport, Upload } from '../src/models/index.js';

// Validation rules, file-upload fields, QR tickets, event reports/moderation and Cloudinary clean-up, all through the HTTP API.
let server: MongoMemoryReplSet;
let app: ReturnType<typeof createApp>;
const realFetch = globalThis.fetch;
const destroyed: string[] = [];
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
const PDF = Buffer.from('%PDF-1.4\n%fake\n');
const api = '/api/v1';
let n = 0;

before(async () => {
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    if (String(url).endsWith('/destroy')) { destroyed.push(String((init.body as FormData).get('public_id'))); return new Response(JSON.stringify({ result: 'ok' }), { status: 200 }); }
    const name = String((init.body as FormData).get('public_id'));
    return new Response(JSON.stringify({ secure_url: `https://res.cloudinary.com/demo/image/upload/v1/eventforge/${name}.png` }), { status: 200 });
  }) as typeof fetch;
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connect(server.getUri('completion'));
  for (const m of Object.values(mongoose.models)) await m.init();
  const config = loadConfig({ JWT_SECRET: 'x'.repeat(40), RATE_LIMIT: 'off', EMAIL_OTP_ENABLED: 'false', STORAGE: 'cloudinary', CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: '1', CLOUDINARY_API_SECRET: 's' });
  app = createApp({ config, sendMail: async () => undefined, storage: createCloudinaryStorage('demo', '1', 's') });
});
after(async () => { globalThis.fetch = realFetch; await disconnect(); await server.stop(); });

const signup = async () => {
  const res = await request(app).post(`${api}/auth/signup`).send({ name: 'Org', email: `c${++n}@example.com`, password: 'password123' }).expect(201);
  return { Authorization: `Bearer ${res.body.token}` };
};
const eventBody = (extra: object = {}) => ({
  name: 'Check Day', description: 'A long enough description', category: 'Conference', eventDate: new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 10),
  startTime: '09:00', endTime: '17:00', venueOrLocation: 'Noida', mode: 'offline', organizerDetails: 'Team', contactInformation: 'a@b.co',
  bannerUrl: '/assets/images/banner-summit.svg', eventLogoUrl: '/assets/images/logo-default.svg', promoVideoUrl: '', galleryUrls: [], maxRegistrations: 40, publish: true, ...extra,
});
const field = (key: string, type: string, extra: object = {}) => ({ id: key, key, label: key.replace(/_/g, ' '), type, required: false, order: 0, placeholder: '', options: [], validationRules: {}, ...extra });
async function publishedEvent(auth: { Authorization: string }, fields: any[]) {
  const { event } = (await request(app).post(`${api}/events`).set(auth).send(eventBody()).expect(201)).body;
  await request(app).put(`${api}/events/${event.id}/registration-form`).set(auth).send({ fields }).expect(200);
  const ticketId = (await request(app).get(`${api}/public/events/${event.slug}`)).body.tickets[0].id;
  return { event, ticketId, register: (answers: object) => request(app).post(`${api}/public/events/${event.slug}/registrations`).send({ ticketCategoryId: ticketId, answers }) };
}

test('custom min/max rules are enforced by the backend', async () => {
  const auth = await signup();
  const e = await publishedEvent(auth, [
    field('full_name', 'short_text', { required: true, validationRules: { minLength: 3, maxLength: 10 } }),
    field('email', 'email', { required: true }),
    field('age', 'number', { validationRules: { minValue: 18, maxValue: 60 } }),
    field('born', 'date'), field('about', 'long_text', { validationRules: { maxLength: 20 } }),
  ]);
  const ok = { full_name: 'Asha', email: 'a@example.com', age: 30, born: '2000-02-28' };
  assert.match((await e.register({ ...ok, full_name: 'Al' }).expect(400)).body.error.message, /at least 3/);
  assert.match((await e.register({ ...ok, full_name: 'Abcdefghijk' }).expect(400)).body.error.message, /at most 10/);
  assert.match((await e.register({ ...ok, age: 17 }).expect(400)).body.error.message, /at least 18/);
  assert.match((await e.register({ ...ok, age: 61 }).expect(400)).body.error.message, /at most 60/);
  await e.register({ ...ok, age: 'abc' }).expect(400);
  await e.register({ ...ok, born: '2001-02-30' }).expect(400);
  await e.register({ ...ok, email: 'not-an-email' }).expect(400);
  assert.match((await e.register({ ...ok, about: 'x'.repeat(21) }).expect(400)).body.error.message, /at most 20/);
  await e.register(ok).expect(201);
});

test('file upload fields: public upload, verification, attach once, organizer-only access', async () => {
  const auth = await signup();
  const e = await publishedEvent(auth, [
    field('full_name', 'short_text', { required: true }), field('email', 'email', { required: true }),
    field('resume', 'file_upload', { required: true, validationRules: { maxFileSizeMb: 1 } }),
  ]);
  const upload = (buf: Buffer, name = 'cv.pdf') => request(app).post(`${api}/public/events/${e.event.slug}/uploads`).field('fieldKey', 'resume').attach('file', buf, name);
  await upload(Buffer.from('plain text, not a file type')).expect(400);
  await request(app).post(`${api}/public/events/${e.event.slug}/uploads`).field('fieldKey', 'full_name').attach('file', PDF, 'x.pdf').expect(400); // not a file field
  await upload(Buffer.concat([PDF, Buffer.alloc(1.5 * 1024 * 1024)])).expect(400); // over the field's 1 MB rule
  const file = (await upload(PDF).expect(201)).body.file;
  assert.match(file.url, /^https:\/\/res\.cloudinary\.com\//);
  assert.equal(file.mimeType, 'application/pdf');

  await e.register({ full_name: 'Asha', email: 'a@example.com' }).expect(400); // required file missing
  await e.register({ full_name: 'Asha', email: 'a@example.com', resume: 'https://evil.example/x.pdf' }).expect(400); // not one of our uploads
  const reg = await e.register({ full_name: 'Asha', email: 'a@example.com', resume: file }).expect(201);
  await e.register({ full_name: 'Bob', email: 'b@example.com', resume: file }).expect(400); // same file cannot be reused

  const people = (await request(app).get(`${api}/events/${e.event.id}/participants`).set(auth).expect(200)).body.participants;
  assert.equal(people[0].answers.find((a: any) => a.fieldKey === 'resume').value, file.url);
  const csv = (await request(app).get(`${api}/events/${e.event.id}/participants/export?format=csv`).set(auth).expect(200)).text;
  assert.ok(csv.includes(file.url));
  const stored = await Upload.findOne({ url: file.url }).lean();
  assert.equal(stored?.kind, 'registration_file');
  assert.ok(reg.body.registrationId);
  // another organization cannot read this participant
  const other = await signup();
  await request(app).get(`${api}/events/${e.event.id}/participants`).set(other).expect(404);
});

test('QR ticket is real, verifiable and never trusted on its own', async () => {
  const auth = await signup();
  const e = await publishedEvent(auth, [field('full_name', 'short_text', { required: true }), field('email', 'email', { required: true })]);
  const reg = await e.register({ full_name: 'Asha', email: 'a@example.com' }).expect(201);
  const code = reg.body.registrationId;
  const conf = (await request(app).get(`${api}/public/registrations/${code}`).expect(200)).body.confirmation;
  assert.match(conf.qrCodeDataUrl, /^data:image\/png;base64,[A-Za-z0-9+/=]{200,}/);
  // The QR carries a full link that phone cameras can open (not bare "EF:<code>" text).
  assert.equal(conf.ticketUrl, `http://localhost:4200/ticket/${code}`);
  const other = (await request(app).get(`${api}/public/registrations/${code}?origin=https://evil.example`).expect(200)).body.confirmation;
  assert.equal(other.ticketUrl, `http://localhost:4200/ticket/${code}`); // unknown origins are ignored

  const pub = (await request(app).get(`${api}/public/registrations/${code}/verify`).expect(200)).body;
  assert.deepEqual([pub.valid, pub.eventName, 'participantName' in pub], [true, 'Check Day', false]);
  assert.equal((await request(app).get(`${api}/public/registrations/REG-0000000000000000/verify`).expect(200)).body.valid, false);

  const verify = (token: any, c = `EF:${code}`) => request(app).post(`${api}/events/${e.event.id}/verify-ticket`).set(token).send({ code: c });
  const ok = (await verify(auth).expect(200)).body;
  assert.deepEqual([ok.valid, ok.participantName], [true, 'Asha']);
  assert.equal((await verify(auth, conf.ticketUrl).expect(200)).body.valid, true); // scanned link works at the check-in desk
  assert.equal((await verify(auth, 'EF:REG-FFFFFFFFFFFFFFFF').expect(200)).body.valid, false);
  await verify(await signup()).expect(404); // another organization
  await request(app).post(`${api}/events/${e.event.id}/verify-ticket`).send({ code }).expect(401);

  const people = (await request(app).get(`${api}/events/${e.event.id}/participants`).set(auth)).body.participants;
  await request(app).post(`${api}/events/${e.event.id}/participants/${people[0].id}/cancel`).set(auth).expect(204);
  const after = (await verify(auth).expect(200)).body;
  assert.deepEqual([after.valid, after.reason], [false, 'This registration was cancelled']);
});

test('event reports feed the admin queue, counters and takedown', async () => {
  await createAdmin('admin@example.com', 'a-very-long-admin-password');
  const admin = { Authorization: `Bearer ${(await request(app).post(`${api}/admin/auth/login`).send({ email: 'admin@example.com', password: 'a-very-long-admin-password' }).expect(200)).body.token}` };
  const auth = await signup();
  const { event } = (await request(app).post(`${api}/events`).set(auth).send(eventBody({ name: 'Reported Day' })).expect(201)).body;
  const report = (email: string) => request(app).post(`${api}/public/events/${event.slug}/report`).send({ reason: 'This looks like a scam', reporterEmail: email, category: 'fraud' });
  await request(app).post(`${api}/public/events/no-such-event/report`).send({ reason: 'This looks like a scam', reporterEmail: 'a@b.co' }).expect(404);
  await report('r1@example.com').expect(201);
  await report('r1@example.com').expect(201); // duplicate open report from the same e-mail is ignored
  await report('r2@example.com').expect(201);
  assert.equal(await EventReport.countDocuments({ eventId: event.id }), 2);

  const overview = (await request(app).get(`${api}/admin/overview`).set(admin).expect(200)).body.overview;
  assert.deepEqual([overview.reportedEventsCount, overview.pendingReports], [1, 2]);
  const listed = (await request(app).get(`${api}/admin/events`).set(admin).expect(200)).body.events.find((x: any) => x.id === event.id);
  assert.deepEqual([listed.reportCount, listed.openReportCount], [2, 2]);

  const queue = (await request(app).get(`${api}/admin/reports?status=pending`).set(admin).expect(200)).body;
  assert.equal(queue.total, 2);
  assert.deepEqual([queue.reports[0].eventName, queue.reports[0].category], ['Reported Day', 'fraud']);
  await request(app).patch(`${api}/admin/reports/${queue.reports[0].id}`).set(admin).send({ status: 'dismissed', note: 'Not an issue' }).expect(204);
  await request(app).patch(`${api}/admin/reports/${queue.reports[1].id}`).set(admin).send({ status: 'reviewing' }).expect(204);
  const dismissed = (await request(app).get(`${api}/admin/reports?status=dismissed`).set(admin)).body.reports[0];
  assert.deepEqual([dismissed.status, dismissed.reviewNote, !!dismissed.reviewedAt], ['dismissed', 'Not an issue', true]);
  assert.equal((await request(app).get(`${api}/admin/overview`).set(admin)).body.overview.reportedEventsCount, 1); // the reviewing one is still open

  await request(app).get(`${api}/admin/reports`).set(auth).expect(403); // organizations cannot see reports
  await request(app).get(`${api}/admin/reports`).expect(401);

  await request(app).post(`${api}/admin/reports/${queue.reports[1].id}/takedown`).set(admin).send({ reason: 'Fraudulent event' }).expect(204);
  assert.equal((await request(app).get(`${api}/admin/reports?status=action_taken`).set(admin)).body.total, 1);
  assert.equal((await request(app).get(`${api}/admin/overview`).set(admin)).body.overview.reportedEventsCount, 0);
  const taken = (await request(app).get(`${api}/admin/events`).set(admin)).body.events.find((x: any) => x.id === event.id);
  assert.deepEqual([taken.publicationStatus, taken.takedownReason], ['taken_down', 'Fraudulent event']);
  await request(app).get(`${api}/public/events/${event.slug}`).expect(404);
});

test('replacing a banner deletes the old Cloudinary file; files still in use are kept', async () => {
  const auth = await signup();
  const up = async () => (await request(app).post(`${api}/uploads`).set(auth).attach('file', PNG, { filename: 'b.png', contentType: 'image/png' }).expect(201)).body.url as string;
  const first = await up(); const second = await up();
  const { event } = (await request(app).post(`${api}/events`).set(auth).send(eventBody({ bannerUrl: first, galleryUrls: [second] })).expect(201)).body;
  const before = destroyed.length;
  const third = await up();
  await request(app).patch(`${api}/events/${event.id}`).set(auth).send({ bannerUrl: third }).expect(200);
  assert.equal(destroyed.length, before + 1);
  assert.equal(await Upload.countDocuments({ url: first }), 0);
  assert.equal(await Upload.countDocuments({ url: second }), 1); // still used by the gallery
  assert.match((await Upload.findOne({ url: third }).lean())?.publicId ?? '', /^eventforge\//);
});
