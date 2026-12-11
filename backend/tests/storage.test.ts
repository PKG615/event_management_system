import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connect, disconnect } from '../src/db.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { createMongoStorage } from '../src/services/storage.js';

let server: MongoMemoryReplSet;
before(async () => {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connect(server.getUri('storage'));
});
after(async () => { await disconnect(); await server.stop(); });

test('MongoDB storage saves, serves and removes a file', async () => {
  const storage = createMongoStorage();
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(300_000, 7)]); // spans several GridFS chunks
  const url = await storage.save('a.png', png, 'image/png');
  assert.equal(url, '/uploads/a.png');

  const config = loadConfig({ JWT_SECRET: 'x'.repeat(40), RATE_LIMIT: 'off' });
  const app = createApp({ config, sendMail: async () => {}, storage });
  const res = await request(app).get(url).buffer(true).parse((r, cb) => {
    const chunks: Buffer[] = [];
    r.on('data', (c) => chunks.push(c));
    r.on('end', () => cb(null, Buffer.concat(chunks)));
  }).expect(200);
  assert.equal(res.headers['content-type'], 'image/png');
  assert.ok((res.body as Buffer).equals(png));

  await request(app).get('/uploads/missing.png').expect(404);
  await storage.remove(url);
  await request(app).get(url).expect(404);
});

test('STORAGE defaults to mongo, or blob when a token is set', () => {
  const base = { JWT_SECRET: 'x'.repeat(40) };
  assert.equal(loadConfig(base).storage, 'mongo');
  assert.equal(loadConfig({ ...base, BLOB_READ_WRITE_TOKEN: 't' }).storage, 'blob');
  assert.equal(loadConfig({ ...base, STORAGE: 'disk' }).storage, 'disk');
  assert.throws(() => loadConfig({ ...base, STORAGE: 'blob' }));
  assert.throws(() => loadConfig({ ...base, STORAGE: 'nope' }));
});
