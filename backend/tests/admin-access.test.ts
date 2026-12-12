/**
 * Mandatory signup verification, organization isolation and full platform-admin access (profile edit, support session).
 * Runs the real HTTP API against an in-memory MongoDB.
 */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connect, disconnect } from '../src/db.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { createLocalStorage } from '../src/services/storage.js';
import { createAdmin } from '../src/services/auth.js';
import { AuditLog } from '../src/models/index.js';

let server: MongoMemoryReplSet;
let uploadDir: string;
let app: ReturnType<typeof createApp>;
const mails: { to: string; text: string }[] = [];
const api = '/api/v1';
let n = 0;
const base = () => ({ JWT_SECRET: 'x'.repeat(40), UPLOAD_DIR: uploadDir, RATE_LIMIT: 'off' });

before(async () => {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connect(server.getUri('adminaccess'));
  for (const m of Object.values(mongoose.models)) await m.init();
  uploadDir = await mkdtemp(path.join(tmpdir(), 'adm-'));
  // E-mail OTP is on by default, so every signup must be verified before it gets a token.
  app = createApp({ config: loadConfig(base()), sendMail: async (m) => { mails.push(m); }, storage: createLocalStorage(uploadDir) });
  await createAdmin('root@example.com', 'a-very-long-admin-password');
});
after(async () => { await disconnect(); await server.stop(); await rm(uploadDir, { recursive: true, force: true }); });

/** Registers an organization the real way: signup, then the e-mailed code. */
async function newOrg(name = 'Org') {
  const email = `a${++n}@example.com`;
  const signup = await request(app).post(`${api}/auth/signup`).send({ name, email, password: 'password123' }).expect(201);
  assert.equal(signup.body.verificationRequired, true);
  assert.equal(signup.body.token, undefined); // no session before the code is entered
  const code = [...mails].reverse().find((m) => m.to === email)!.text.match(/\b(\d{6})\b/)![1];
  const done = (await request(app).post(`${api}/auth/otp/verify`).send({ email, channel: 'email', code }).expect(200)).body;
  return { email, id: done.organization._id ?? done.organization.id, auth: { Authorization: `Bearer ${done.token}` } };
}
const adminAuth = async () => ({ Authorization: `Bearer ${(await request(app).post(`${api}/admin/auth/login`).send({ email: 'root@example.com', password: 'a-very-long-admin-password' }).expect(200)).body.token}` });
const eventBody = (name: string) => ({
  name, description: 'A long enough description', category: 'Conference', eventDate: new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 10),
  startTime: '09:00', endTime: '17:00', venueOrLocation: 'Noida', mode: 'offline', organizerDetails: 'Team', contactInformation: 'a@b.co',
  bannerUrl: '/assets/images/banner-summit.svg', eventLogoUrl: '/assets/images/logo-default.svg', promoVideoUrl: '', galleryUrls: [], maxRegistrations: 40, publish: true,
});

test('production config forces e-mail verification and accepts SMTP_HOST settings', () => {
  const prod = loadConfig({ ...base(), NODE_ENV: 'production', EMAIL_OTP_ENABLED: 'false', SMTP_HOST: 'smtp.gmail.com', SMTP_PORT: '587', SMTP_USER: 'me@gmail.com', SMTP_PASS: 'abcd efgh ijkl mnop' });
  assert.equal(prod.otp.email.enabled, true);
  assert.equal(prod.smtpUrl, 'smtp://me%40gmail.com:abcdefghijklmnop@smtp.gmail.com:587');
  assert.equal(prod.emailDelivery, 'smtp');
  assert.throws(() => loadConfig({ ...base(), NODE_ENV: 'production' }), /SMTP/);
  assert.equal(loadConfig(base()).emailDelivery, 'console');
});

test('a new organization gets no session until the e-mailed code is entered', async () => {
  const email = `a${++n}@example.com`;
  const res = await request(app).post(`${api}/auth/signup`).send({ name: 'Fresh', email, password: 'password123' }).expect(201);
  assert.deepEqual([res.body.verificationRequired, res.body.token, res.body.emailDelivery], [true, undefined, 'console']);
  await request(app).post(`${api}/auth/login`).send({ email, password: 'password123' }).expect(403); // unverified accounts cannot sign in
  assert.ok(mails.some((m) => m.to === email));
});

test('an organization only sees its own events and cannot reach the admin API', async () => {
  const a = await newOrg('A'), b = await newOrg('B');
  await request(app).post(`${api}/events`).set(a.auth).send(eventBody('Only A')).expect(201);
  const mine = (await request(app).get(`${api}/dashboard/events?period=upcoming`).set(a.auth).expect(200)).body.events;
  assert.deepEqual(mine.map((e: any) => e.name), ['Only A']);
  assert.deepEqual((await request(app).get(`${api}/dashboard/events?period=upcoming`).set(b.auth).expect(200)).body.events, []);
  assert.equal((await request(app).get(`${api}/dashboard/summary`).set(b.auth).expect(200)).body.summary.totalEvents, 0);
  for (const url of ['/admin/overview', '/admin/organizations', '/admin/events', `/admin/organizations/${a.id}`]) {
    await request(app).get(`${api}${url}`).set(a.auth).expect(403);
  }
  await request(app).post(`${api}/admin/organizations/${b.id}/support-session`).set(a.auth).expect(403);
});

test('the admin can read and change any organization profile', async () => {
  const org = await newOrg('Before');
  const admin = await adminAuth();
  const detail = (await request(app).get(`${api}/admin/organizations/${org.id}`).set(admin).expect(200)).body;
  assert.equal(detail.organization.name, 'Before');
  assert.equal(detail.organization.passwordHash, undefined);
  const changed = (await request(app).patch(`${api}/admin/organizations/${org.id}`).set(admin)
    .send({ name: 'After', phone: '+91 98765 43210', description: 'Edited by admin', emailVerified: false }).expect(200)).body.organization;
  assert.deepEqual([changed.name, changed.description, changed.emailVerified], ['After', 'Edited by admin', false]);
  // The admin's change is what the organization sees, and "not verified" forces a new code at the next sign-in.
  await request(app).post(`${api}/auth/login`).send({ email: org.email, password: 'password123' }).expect(403);
  const other = await newOrg('Other');
  await request(app).patch(`${api}/admin/organizations/${org.id}`).set(admin).send({ email: other.email }).expect(409);
  assert.ok(await AuditLog.exists({ action: 'organization.update', targetId: org.id }));
  await request(app).patch(`${api}/admin/organizations/${org.id}`).set(org.auth).send({ name: 'x' }).expect(403);
});

test('an admin support session lets the admin manage the organization events with the normal screens', async () => {
  const org = await newOrg('Managed');
  const admin = await adminAuth();
  const created = (await request(app).post(`${api}/events`).set(org.auth).send(eventBody('Org Event')).expect(201)).body.event;

  const session = (await request(app).post(`${api}/admin/organizations/${org.id}/support-session`).set(admin).expect(200)).body;
  const support = { Authorization: `Bearer ${session.token}` };
  assert.equal(session.organization.name, 'Managed');
  assert.equal((await request(app).get(`${api}/auth/me`).set(support).expect(200)).body.organization.name, 'Managed');
  const listed = (await request(app).get(`${api}/events`).set(support).expect(200)).body.events;
  assert.deepEqual(listed.map((e: any) => e.name), ['Org Event']);
  await request(app).patch(`${api}/events/${created.id}`).set(support).send({ name: 'Renamed by admin' }).expect(200);
  assert.equal((await request(app).get(`${api}/events/${created.id}`).set(org.auth).expect(200)).body.event.name, 'Renamed by admin');
  // The organization's own login keeps working (the support session did not revoke it).
  await request(app).get(`${api}/auth/me`).set(org.auth).expect(200);
  assert.ok(await AuditLog.exists({ action: 'organization.impersonate', targetId: org.id }));

  await request(app).patch(`${api}/admin/organizations/${org.id}/status`).set(admin).send({ status: 'deactivated', reason: 'test' }).expect(204);
  await request(app).post(`${api}/admin/organizations/${org.id}/support-session`).set(admin).expect(400);
});
