/**
 * FILE: CLI: post-deployment smoke test against a running API (`BASE_URL=... npm run smoke`). Checks health and key public endpoints.
 */
// Post-deployment smoke test: BASE_URL=https://api.example.com npm run smoke
// Optional: SMOKE_EMAIL, SMOKE_PASSWORD (an organization account), SMOKE_SLUG (a published event)
const base = (process.env.BASE_URL ?? 'http://localhost:4000').replace(/\/$/, '');
const call = (path: string, init?: RequestInit) => fetch(`${base}${path}`, init);
const json = { 'content-type': 'application/json' };
let failed = 0;
const check = async (name: string, run: () => Promise<boolean>) => {
  const ok = await run().catch(() => false);
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
};

await check('health reports database up', async () => (await call('/health')).status === 200);
await check('private route rejects missing token', async () => (await call('/api/v1/events')).status === 401);
await check('admin route rejects missing token', async () => (await call('/api/v1/admin/overview')).status === 401);
await check('unknown public event returns 404 JSON error', async () => {
  const res = await call('/api/v1/public/events/no-such-event-xyz');
  return res.status === 404 && (await res.json()).error.code === 'NOT_FOUND';
});
await check('wrong password is rejected', async () =>
  (await call('/api/v1/auth/login', { method: 'POST', headers: json, body: JSON.stringify({ email: 'nobody@example.com', password: 'wrong-password' }) })).status === 401);
if (process.env.SMOKE_EMAIL && process.env.SMOKE_PASSWORD) {
  await check('test organization can log in and read its dashboard', async () => {
    const login = await call('/api/v1/auth/login', { method: 'POST', headers: json, body: JSON.stringify({ email: process.env.SMOKE_EMAIL, password: process.env.SMOKE_PASSWORD }) });
    const { token } = await login.json();
    return (await call('/api/v1/dashboard/summary', { headers: { authorization: `Bearer ${token}` } })).status === 200;
  });
}
if (process.env.SMOKE_SLUG) {
  await check('public event page loads without login', async () => (await call(`/api/v1/public/events/${process.env.SMOKE_SLUG}`)).status === 200);
}
process.exit(failed ? 1 : 0);
