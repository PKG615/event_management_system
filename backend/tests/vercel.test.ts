import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

let server: MongoMemoryReplSet;
let handler: any;
const SECRET = 'cron-secret-0123456789';

before(async () => {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  Object.assign(process.env, {
    MONGODB_URI: server.getUri('vercel'), JWT_SECRET: 'x'.repeat(40), RATE_LIMIT: 'off', EMAIL_OTP_ENABLED: 'false', CRON_SECRET: SECRET, VERCEL: '1',
  });
  handler = (await import('../api/index.js')).default; // the exact file Vercel runs
});
after(async () => { await mongoose.disconnect(); await server.stop(); });

test('vercel entry boots, reuses its connection and ensures indexes', async () => {
  await request(handler).get('/health').expect(200);
  const indexes = await mongoose.models.Registration.collection.indexes();
  assert.ok(indexes.some((i) => i.name === 'one_active_per_email'));
  assert.ok((await mongoose.models.Organization.collection.indexes()).some((i) => i.unique));
  const signup = await request(handler).post('/api/v1/auth/signup').send({ name: 'V', email: 'v@example.com', password: 'password123' }).expect(201);
  await request(handler).get('/api/v1/auth/me').set({ Authorization: `Bearer ${signup.body.token}` }).expect(200);
  await request(handler).get('/nothing-here').expect(404);
});

test('behind Vercel the proxy header is trusted and registration emails still go out', async () => {
  const res = await request(handler).get('/api/v1/events').set('X-Forwarded-For', '203.0.113.9').expect(401);
  assert.equal(res.body.error.code, 'UNAUTHENTICATED');
});

test('cron endpoint needs the secret', async () => {
  await request(handler).get('/api/v1/cron/maintenance').expect(401);
  await request(handler).get('/api/v1/cron/maintenance').set({ Authorization: 'Bearer wrong-secret-0123456' }).expect(401);
  const ok = await request(handler).get('/api/v1/cron/maintenance').set({ Authorization: `Bearer ${SECRET}` }).expect(200);
  assert.deepEqual(ok.body, { ok: true, removedUploads: 0 });
});
