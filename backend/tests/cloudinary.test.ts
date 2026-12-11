import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { afterEach, describe, it } from 'node:test';
import { createCloudinaryStorage, verifyCloudinary } from '../src/services/storage.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

describe('Cloudinary storage (no network, fetch stubbed)', () => {
  it('signs the upload server-side and returns the https URL', async () => {
    let seen: { url: string; form: FormData } | undefined;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      seen = { url, form: init.body as FormData };
      return new Response(JSON.stringify({ secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/eventforge/abc.png' }), { status: 200 });
    }) as typeof fetch;
    const storage = createCloudinaryStorage('demo', '123456789012345', 'topsecret', 'eventforge');
    const url = await storage.save('abc.png', Buffer.from([0x89, 0x50, 0x4e, 0x47]), 'image/png');
    assert.equal(url, 'https://res.cloudinary.com/demo/image/upload/v1/eventforge/abc.png');
    assert.equal(seen!.url, 'https://api.cloudinary.com/v1_1/demo/image/upload');
    const timestamp = String(seen!.form.get('timestamp'));
    const expected = createHash('sha1').update(`folder=eventforge&public_id=abc&timestamp=${timestamp}topsecret`).digest('hex');
    assert.equal(seen!.form.get('signature'), expected);
    assert.equal(seen!.form.get('api_secret'), null); // the secret never leaves the backend
  });

  it('reports the provider reason when Cloudinary rejects the upload', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ error: { message: 'Invalid cloud_name nope' } }), { status: 401 })) as typeof fetch;
    const storage = createCloudinaryStorage('nope', 'k', 's');
    await assert.rejects(() => storage.save('a.png', Buffer.from([1]), 'image/png'), /Cloudinary: Invalid cloud_name nope/);
  });

  it('verifyCloudinary reports success and failure', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ status: 'ok' }), { status: 200 })) as typeof fetch;
    assert.deepEqual(await verifyCloudinary('demo', 'k', 's'), { ok: true });
    globalThis.fetch = (async () => new Response(JSON.stringify({ error: { message: 'Invalid cloud_name x' } }), { status: 401 })) as typeof fetch;
    assert.deepEqual(await verifyCloudinary('x', 'k', 's'), { ok: false, reason: 'Invalid cloud_name x' });
  });
});
