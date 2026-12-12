/**
 * Signup verification by one-time password: e-mail OTP (active by default) and mobile OTP (off by default, switchable by env).
 * Runs the real HTTP API against an in-memory MongoDB; e-mails and SMS are captured instead of sent.
 */
import { after, before, beforeEach, test } from 'node:test';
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
import { createOrganization } from '../src/services/organizations.js';
import { toE164 } from '../src/services/sms.js';
import { Organization, OtpChallenge } from '../src/models/index.js';

let server: MongoMemoryReplSet;
let uploadDir: string;
let mailDown = false;
const mails: { to: string; subject: string; text: string }[] = [];
const texts: { to: string; text: string }[] = [];
const sendMail = async (mail: { to: string; subject: string; text: string }) => { if (mailDown) throw new Error('SMTP down'); mails.push(mail); };
const sendSms = async (sms: { to: string; text: string }) => { texts.push(sms); };
const api = '/api/v1/auth';
let n = 0;
const env = (extra: Record<string, string> = {}) => ({ JWT_SECRET: 'x'.repeat(40), UPLOAD_DIR: uploadDir, RATE_LIMIT: 'off', ...extra });
const makeApp = (extra: Record<string, string> = {}) => createApp({ config: loadConfig(env(extra)), sendMail, sendSms, storage: createLocalStorage(uploadDir) });
let app: ReturnType<typeof makeApp>;
const code6 = (text: string) => text.match(/\b(\d{6})\b/)![1]!;
const lastMailTo = (email: string) => [...mails].reverse().find((m) => m.to === email)!;
const lastCode = (email: string) => code6(lastMailTo(email).text);
const newEmail = () => `otp${++n}@example.com`;
const body = (email: string, extra: object = {}) => ({ name: 'Org', email, password: 'password123', ...extra });
const backdate = (organizationId: any, channel: 'email' | 'phone') =>
  OtpChallenge.updateOne({ organizationId, channel }, { lastSentAt: new Date(Date.now() - 120_000) });
const waitFor = async (check: () => boolean) => { for (let i = 0; i < 50 && !check(); i++) await new Promise((r) => setTimeout(r, 20)); };

before(async () => {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connect(server.getUri('otp'));
  for (const m of Object.values(mongoose.models)) await m.init();
  uploadDir = await mkdtemp(path.join(tmpdir(), 'otp-'));
  app = makeApp();
});
after(async () => { await disconnect(); await server.stop(); await rm(uploadDir, { recursive: true, force: true }); });
beforeEach(() => { mails.length = 0; texts.length = 0; mailDown = false; });

test('signup sends an e-mail code and gives no token until it is verified', async () => {
  const email = newEmail();
  const res = await request(app).post(`${api}/signup`).send(body(email, { phone: '+91 98765 43210' })).expect(201);
  assert.equal(res.body.verificationRequired, true);
  assert.equal(res.body.token, undefined);
  assert.deepEqual(res.body.channels.map((c: any) => c.channel), ['email']); // mobile OTP is inactive by default
  assert.match(res.body.channels[0].sentTo, /^o\*+@example\.com$/);
  assert.equal(mails.length, 1);
  assert.equal(mails[0]!.to, email);
  assert.match(mails[0]!.text, /\b\d{6}\b/);
  assert.equal(texts.length, 0);
  const stored: any = await OtpChallenge.findOne({ channel: 'email' }).sort({ createdAt: -1 }).select('+codeHash').lean();
  assert.notEqual(stored.codeHash, lastCode(email)); // only a hash is stored
  assert.equal(stored.codeHash.length, 64);
});

test('wrong code is rejected, right code signs the organization in, and a code works only once', async () => {
  const email = newEmail();
  await request(app).post(`${api}/signup`).send(body(email)).expect(201);
  const code = lastCode(email);
  const wrong = code === '000000' ? '111111' : '000000';
  await request(app).post(`${api}/otp/verify`).send({ email, channel: 'email', code: wrong }).expect(400);
  await request(app).post(`${api}/otp/verify`).send({ email, channel: 'email', code: '12ab' }).expect(400);
  const ok = await request(app).post(`${api}/otp/verify`).send({ email, channel: 'email', code }).expect(200);
  assert.equal(ok.body.complete, true);
  assert.equal(ok.body.organization.emailVerified, true);
  assert.ok(!JSON.stringify(ok.body).includes('passwordHash'));
  await request(app).get(`${api}/me`).set({ Authorization: `Bearer ${ok.body.token}` }).expect(200);
  await request(app).post(`${api}/otp/verify`).send({ email, channel: 'email', code }).expect(400);
  await request(app).post(`${api}/login`).send({ email, password: 'password123' }).expect(200);
});

test('login is blocked until verified and then tells the client to open the verify page', async () => {
  const email = newEmail();
  await request(app).post(`${api}/signup`).send(body(email)).expect(201);
  await request(app).post(`${api}/login`).send({ email, password: 'wrong-password' }).expect(401);
  const res = await request(app).post(`${api}/login`).send({ email, password: 'password123' }).expect(403);
  assert.equal(res.body.error.code, 'NOT_VERIFIED');
  assert.equal(res.body.error.details.email, email);
  assert.equal(res.body.error.details.channels[0].channel, 'email');
  assert.equal(res.body.token, undefined);
  // The same e-mail cannot register twice while the first signup is waiting for its code.
  const again = await request(app).post(`${api}/signup`).send(body(email)).expect(409);
  assert.equal(again.body.error.code, 'CONFLICT');
});

test('too many wrong guesses lock the code; a resend gives a new one', async () => {
  const email = newEmail();
  await request(app).post(`${api}/signup`).send(body(email)).expect(201);
  const org = (await Organization.findOne({ email }))!;
  const code = lastCode(email);
  const wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) await request(app).post(`${api}/otp/verify`).send({ email, channel: 'email', code: wrong }).expect(400);
  await request(app).post(`${api}/otp/verify`).send({ email, channel: 'email', code }).expect(400); // locked, even though correct
  await backdate(org._id, 'email');
  await request(app).post(`${api}/otp/resend`).send({ email, channel: 'email' }).expect(200);
  await waitFor(() => mails.length === 2);
  assert.equal(mails.length, 2);
  await request(app).post(`${api}/otp/verify`).send({ email, channel: 'email', code: lastCode(email) }).expect(200);
});

test('expired code is rejected', async () => {
  const email = newEmail();
  await request(app).post(`${api}/signup`).send(body(email)).expect(201);
  const org = (await Organization.findOne({ email }))!;
  await OtpChallenge.updateOne({ organizationId: org._id, channel: 'email' }, { expiresAt: new Date(Date.now() - 1000) });
  await request(app).post(`${api}/otp/verify`).send({ email, channel: 'email', code: lastCode(email) }).expect(400);
});

test('resend answers the same for unknown accounts, respects the cooldown and the hourly cap', async () => {
  const strict = makeApp({ OTP_MAX_SENDS_PER_HOUR: '2' });
  const unknown = await request(strict).post(`${api}/otp/resend`).send({ email: 'nobody@example.com', channel: 'email' }).expect(200);
  assert.equal(typeof unknown.body.resendAfterSeconds, 'number');
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(mails.length, 0);

  const email = newEmail();
  await request(strict).post(`${api}/signup`).send(body(email)).expect(201); // send 1
  const org = (await Organization.findOne({ email }))!;
  await request(strict).post(`${api}/otp/resend`).send({ email, channel: 'email' }).expect(200); // inside the cooldown
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(mails.length, 1);
  await backdate(org._id, 'email');
  await request(strict).post(`${api}/otp/resend`).send({ email, channel: 'email' }).expect(200); // send 2
  await waitFor(() => mails.length === 2);
  await backdate(org._id, 'email');
  await request(strict).post(`${api}/otp/resend`).send({ email, channel: 'email' }).expect(200); // hourly cap reached
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(mails.length, 2);
});

test('if the e-mail cannot be sent the signup is rolled back', async () => {
  const email = newEmail();
  mailDown = true;
  const res = await request(app).post(`${api}/signup`).send(body(email)).expect(502);
  assert.equal(res.body.error.code, 'OTP_UNAVAILABLE');
  assert.equal(await Organization.countDocuments({ email }), 0);
  mailDown = false;
  await request(app).post(`${api}/signup`).send(body(email)).expect(201);
});

test('mobile OTP is switched on by MOBILE_OTP_ENABLED: both codes are needed', async () => {
  const both = makeApp({ MOBILE_OTP_ENABLED: 'true' });
  const email = newEmail();
  const res = await request(both).post(`${api}/signup`).send(body(email, { phone: '98765 43210' })).expect(201);
  assert.deepEqual(res.body.channels.map((c: any) => c.channel), ['email', 'phone']);
  assert.equal(mails.length, 1);
  assert.equal(texts.length, 1);
  assert.equal(texts[0]!.to, '+919876543210');
  const first = await request(both).post(`${api}/otp/verify`).send({ email, channel: 'email', code: lastCode(email) }).expect(200);
  assert.equal(first.body.complete, false);
  assert.equal(first.body.token, undefined);
  await request(both).post(`${api}/login`).send({ email, password: 'password123' }).expect(403); // phone still pending
  const last = await request(both).post(`${api}/otp/verify`).send({ email, channel: 'phone', code: code6(texts.at(-1)!.text) }).expect(200);
  assert.equal(last.body.complete, true);
  assert.ok(last.body.token);
  await request(both).post(`${api}/login`).send({ email, password: 'password123' }).expect(200);
});

test('with both channels off signup signs in at once, and old accounts are never locked out', async () => {
  const off = makeApp({ EMAIL_OTP_ENABLED: 'false' });
  const res = await request(off).post(`${api}/signup`).send(body(newEmail())).expect(201);
  assert.ok(res.body.token);
  assert.equal(mails.length, 0);
  const legacy = await createOrganization({ name: 'Old', email: newEmail(), password: 'password123', phone: '+91 98765 43210' }); // no verification flags
  await request(app).post(`${api}/login`).send({ email: legacy.email, password: 'password123' }).expect(200);
  await request(makeApp({ MOBILE_OTP_ENABLED: 'true' })).post(`${api}/login`).send({ email: legacy.email, password: 'password123' }).expect(200);
});

test('configuration is validated and phone numbers become E.164', () => {
  assert.throws(() => loadConfig(env({ MOBILE_OTP_ENABLED: 'true', SMS_PROVIDER: 'twilio' })), /TWILIO/);
  assert.throws(() => loadConfig(env({ NODE_ENV: 'production', SMTP_URL: 'smtp://x', MOBILE_OTP_ENABLED: 'true' })), /SMS_PROVIDER/);
  assert.equal(loadConfig(env()).otp.phone.enabled, false);
  assert.equal(loadConfig(env()).otp.email.enabled, true);
  assert.equal(toE164('+1 (415) 555-0190', '+91'), '+14155550190');
  assert.equal(toE164('098765-43210', '+91'), '+919876543210');
});
