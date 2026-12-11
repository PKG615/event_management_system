/**
 * Browser smoke test (Playwright + Chromium). Serves the built frontend and mocks /api/v1 with fixtures,
 * so no backend or MongoDB is needed. Run: npm run build:dev && npm run e2e:ui
 * Covers: QR PNG download, check-in card, reports panel, section drag-drop, responsive overflow at 375/768/1440px.
 */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const DIST = path.resolve(__dirname, '../dist/eventforge-frontend/browser');
const QR = require(path.resolve(__dirname, '../../backend/node_modules/qrcode'));
const SHOTS = path.resolve(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  let p = path.join(DIST, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(DIST) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(DIST, 'index.html');
  res.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});

const now = new Date().toISOString();
const ev = { id: 'e1', organizationId: 'o1', name: 'DevSummit 2026', description: 'A summit', category: 'Tech', eventDate: '2027-02-10T00:00:00.000Z', startTime: '10:00', endTime: '17:00', venueOrLocation: 'Noida Expo', mode: 'offline', organizerDetails: '', contactInformation: '', bannerUrl: '/assets/images/banner-summit.svg', eventLogoUrl: '', galleryImages: [], promoVideoUrl: '', slug: 'devsummit-2026', publicationStatus: 'published', registrationStatus: 'open', maxRegistrations: 100, registrationStartAt: null, registrationEndAt: null, takedownReason: null, confirmedRegistrations: 2, remainingSeats: 98, createdAt: now, updatedAt: now };
const sec = (i, type, title) => ({ id: 's' + i, type, title, subtitle: '', content: 'Content ' + title, imageUrl: '', order: i, isVisible: true });
const landing = { eventId: 'e1', templateKey: 'editorial', heading: 'DevSummit', description: 'Join us', highlights: ['One', 'Two'], theme: { primaryColor: '#6d28d9', backgroundStyle: 'light', fontFamily: 'Outfit', buttonStyle: 'rounded' }, sections: [sec(1, 'about', 'About'), sec(2, 'schedule', 'Schedule'), sec(3, 'faqs', 'FAQ')] };
const ticket = { id: 't1', eventId: 'e1', name: 'General', description: '', quantity: 100, confirmedCount: 2, remainingCount: 98, saleStartAt: null, saleEndAt: null, isActive: true, price: 0 };
const formSchema = { id: 'f1', eventId: 'e1', fields: [{ id: 'n', key: 'name', label: 'Full name', type: 'text', required: true, order: 1, options: [], placeholder: '', validation: {} }] };
const report = (id, status, evStatus='published') => ({ id, eventId: 'e1', eventName: 'DevSummit 2026', eventSlug: 'devsummit-2026', eventStatus: evStatus, organizationName: 'Acme Org', category: 'spam', reason: 'Looks like spam ' + id, reporterEmail: 'r@x.com', status, createdAt: now, reviewedAt: null, reviewNote: '' });
let reports = [report('r1', 'pending'), report('r2', 'pending')];
const CORS = { 'access-control-allow-origin': 'http://localhost:4300', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'authorization,content-type,x-requested-with', 'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS' };
const calls = []; const unmatched = [];

/**
 * WHAT:  Intercepts every /api/v1 request in the browser and answers with fixtures (org, event, tickets, reports, ...).
 * WHY:   The frontend can be tested without a backend or MongoDB.
 * WHERE: ctx() below, once per browser page. Unknown endpoints are collected in `unmatched` and printed at the end.
 */
async function mockApi(page, qrUrl) {
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request(); const u = new URL(req.url()); const p = u.pathname.replace('/api/v1', ''); const m = req.method();
    calls.push(m + ' ' + p);
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (p === '/auth/me') return json({ organization: { id: 'o1', name: 'Acme Org', email: 'a@acme.com', phone: '', logoUrl: '', description: '', status: 'active', createdAt: now, updatedAt: now } });
    if (p === '/admin/auth/me') return json({ admin: { id: 'a1', email: 'admin@x.com' } });
    if (p === '/admin/overview') return json({ overview: { totalOrganizations: 3, activeOrganizations: 3, totalEvents: 5, publishedEvents: 2, totalRegistrations: 9, reportedEventsCount: 1, pendingReports: reports.filter((r) => r.status === 'pending' || r.status === 'reviewing').length } });
    if (p === '/admin/organizations') return json({ organizations: [] });
    if (p === '/admin/events') return json({ events: [] });
    if (p === '/admin/contact-messages') return json({ messages: [], unread: 0 });
    if (p === '/admin/reports' && m === 'GET') { const s = u.searchParams.get('status'); const list = s === 'open' ? reports.filter((r) => ['pending', 'reviewing'].includes(r.status)) : s === 'all' ? reports : reports.filter((r) => r.status === s); return json({ reports: list, total: list.length, pending: reports.filter((r) => r.status === 'pending' || r.status === 'reviewing').length }); }
    let mm;
    if ((mm = p.match(/^\/admin\/reports\/(\w+)$/)) && m === 'PATCH') { const b = JSON.parse(req.postData()); const r = reports.find((x) => x.id === mm[1]); r.status = b.status; return json({}); }
    if ((mm = p.match(/^\/admin\/reports\/(\w+)\/takedown$/))) { const r = reports.find((x) => x.id === mm[1]); r.status = 'action_taken'; r.eventStatus = 'taken_down'; return json({}); }
    if (p === '/events/e1') return json({ event: ev });
    if (p === '/events/e1/analytics') return json({ event: ev, analytics: { totalRegistrations: 2, maxRegistrations: 100, seatsRemaining: 98, categoryCounts: [{ ticketCategoryId: 't1', name: 'General', quantity: 100, confirmedCount: 2, remainingCount: 98 }], registrationsOverTime: [{ date: '2027-01-01', count: 2 }] } });
    if (p === '/events/e1/participants') return json({ participants: [] });
    if (p === '/events/e1/verify-ticket') { const c = JSON.parse(req.postData()).code; return json(c === 'EVT-GOOD' ? { valid: true, registrationCode: 'EVT-GOOD', participantName: 'Pradeep Kumar', participantEmail: 'pk@example.com', ticketCategoryName: 'General', status: 'confirmed', eventName: ev.name } : { valid: false, reason: 'No registration with this code for this event' }); }
    if (p === '/events/e1/landing-page') return json({ landingPage: landing, event: ev });
    if (p === '/events/e1/landing-page/preview') return json({ preview: bundle() });
    if (p === '/events/e1/registration-form') return json({ formSchema });
    if (p === '/events/e1/tickets') return json({ tickets: [ticket], event: ev });
    if (p === '/public/events/devsummit-2026') return json(bundle());
    if (p === '/public/registrations/EVT-GOOD') return json({ confirmation: { registrationCode: 'EVT-GOOD', eventName: ev.name, eventSlug: ev.slug, eventDate: ev.eventDate, startTime: '10:00', endTime: '17:00', venueOrLocation: 'Noida Expo', mode: 'offline', organizationName: 'Acme Org', ticketCategoryName: 'General', participantName: 'Pradeep Kumar', participantEmail: 'p***@example.com', registeredAt: now, emailDeliveryStatus: 'sent', qrCodeDataUrl: qrUrl, answers: [{ id: 'a1', fieldLabel: 'Full name', value: 'Pradeep Kumar' }] } });
    if (p === '/public/events') return json({ events: [] });
    unmatched.push(m + ' ' + p); return json({});
  });
}
/**
 * WHAT:  Builds the public event bundle (event, landing page, form, tickets).
 * WHY:   Used for GET /public/events/:slug and the page-builder preview.
 * WHERE: mockApi() above.
 */
function bundle() { return { event: ev, organization: { name: 'Acme Org', logoUrl: '', description: '' }, landingPage: landing, formSchema, tickets: [ticket], registrationEligibility: { isOpen: true, reason: null } }; }

const results = []; const ok = (name, pass, note = '') => { results.push({ name, pass, note }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (note ? ' - ' + note : '')); };

(async () => {
  await new Promise((r) => srv.listen(4300, r));
  const qrUrl = await QR.toDataURL('EVT-GOOD', { width: 300 });
  const browser = await chromium.launch();
  const errors = [];
  /**
   * WHAT:  Opens a new browser page with a given viewport, fake login tokens and the API mock.
   * WHY:   Each check runs in a clean page; widths 375/768/1440 test the responsive layout.
   * WHERE: Every check in this script.
   */
  async function ctx(w, h, extra = {}) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, ...extra });
    await c.addInitScript(() => { try { localStorage.setItem('eventforge.orgToken', 't'); localStorage.setItem('eventforge.adminToken', 't'); } catch {} });
    const page = await c.newPage(); await mockApi(page, qrUrl);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
    return page;
  }
  const B = 'http://localhost:4300';
  const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

  // 1. QR download (PNG)
  let page = await ctx(390, 844);
  await page.goto(B + '/registration/EVT-GOOD/success'); await page.waitForSelector('text=Download QR Ticket', {timeout: 8000}).catch(async () => { console.log('BODY:', (await page.textContent('body')).slice(0, 300), calls.slice(-5)); });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Download QR Ticket')]);
  const f = SHOTS + '/ticket-download.png'; await dl.saveAs(f); const buf = fs.readFileSync(f);
  ok('QR ticket download gives a PNG', buf.slice(1, 4).toString() === 'PNG' && buf.length > 5000, dl.suggestedFilename() + ', ' + buf.length + ' bytes, ' + buf.readUInt32BE(16) + 'x' + buf.readUInt32BE(20));
  ok('Success page mobile: no horizontal scroll', await noHScroll(page)); await page.screenshot({ path: SHOTS + '/success-mobile.png', fullPage: true });

  // 2. Check-in card
  page = await ctx(1280, 900);
  await page.goto(B + '/events/e1/manage'); await page.waitForSelector('text=Verify ticket');
  await page.fill('input[placeholder*="EVT" i], section:has-text("Verify ticket") input', 'EVT-GOOD'); await page.click('button:has-text("Verify")');
  await page.waitForSelector('text=Valid ticket'); ok('Check-in: valid code shows green card', (await page.textContent('[role=status]')).includes('Pradeep Kumar'));
  await page.fill('section:has-text("Verify ticket") input', 'EVT-BAD'); await page.click('button:has-text("Verify")');
  await page.waitForSelector('text=Not valid'); ok('Check-in: bad code shows red card', (await page.textContent('[role=status]')).includes('No registration'));
  await page.screenshot({ path: SHOTS + '/manage-desktop.png', fullPage: true });
  const pm = await ctx(390, 844); await pm.goto(B + '/events/e1/manage'); await pm.waitForSelector('text=Verify ticket');
  ok('Manage page mobile: no horizontal scroll', await noHScroll(pm)); await pm.screenshot({ path: SHOTS + '/manage-mobile.png', fullPage: true });

  // 3. Reports panel
  page = await ctx(1280, 900);
  await page.goto(B + '/admin'); await page.waitForSelector('text=Reported events'); await page.waitForSelector('text=Looks like spam r1');
  ok('Reports panel lists open reports', (await page.locator('text=/Looks like spam r\\d/').count()) === 2);
  page.on('dialog', (d) => d.accept());
  await page.click('button:has-text("Mark reviewing") >> nth=0'); await page.waitForFunction(() => document.body.innerText.includes('reviewing'));
  ok('Reports: Mark reviewing updates status', reports.find((r) => r.id === 'r1').status === 'reviewing');
  await page.locator('button:text-is("Dismiss")').first().click(); await page.waitForFunction(() => !document.body.innerText.includes('Looks like spam r1'));
  ok('Reports: Dismiss removes it from the open queue', reports.find((r) => r.id === 'r1').status === 'dismissed');
  await page.locator('button:has-text("Take down event")').first().click(); await page.waitForFunction(() => !document.body.innerText.includes('Looks like spam r2'));
  ok('Reports: Take down (with confirm) resolves report', reports.find((r) => r.id === 'r2').status === 'action_taken' && reports.find((r) => r.id === 'r2').eventStatus === 'taken_down');
  
  console.log('report states:', reports.map((r) => r.id + ':' + r.status + '/' + r.eventStatus).join(', '));
  await page.screenshot({ path: SHOTS + '/admin-reports-desktop.png', fullPage: true });
  const pa = await ctx(390, 844); await pa.goto(B + '/admin'); await pa.waitForSelector('text=Reported events'); await pa.screenshot({ path: SHOTS + '/admin-reports-mobile.png', fullPage: true });
  ok('Admin page mobile: page itself has no horizontal scroll', await noHScroll(pa));

  // 4. Drag-drop in page builder
  page = await ctx(1280, 1000);
  await page.goto(B + '/events/e1/page-builder'); await page.waitForSelector('text=Page Sections');
  const titles = () => page.locator('[cdkdrag], .cdk-drag').locator('p.font-semibold').allTextContents();
  const before = await titles();
  const el = page.locator('.cdk-drag').nth(0), tg = page.locator('.cdk-drag').nth(2); await el.scrollIntoViewIfNeeded();
  const a = await el.boundingBox(), b = await tg.boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
  for (let i = 1; i <= 20; i++) await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + (b.y + b.height - a.y) * i / 20, { steps: 2 });
  await page.mouse.up(); await page.waitForTimeout(600);
  const after = await titles();
  ok('Drag-drop reorders sections', before[0].includes('About') && after[2].includes('About'), before.join(' | ') + '  ->  ' + after.join(' | '));
  await page.screenshot({ path: SHOTS + '/page-builder-desktop.png', fullPage: true });

  // 5. Responsive: public event + page-builder + form-builder at 3 widths
  for (const [w, h] of [[375, 812], [768, 1024], [1440, 900]]) {
    for (const route of ['/event/devsummit-2026', '/events/e1/page-builder', '/events/e1/form-builder', '/events/e1/tickets']) {
      const pg = await ctx(w, h); await pg.goto(B + route); await pg.waitForLoadState('networkidle'); await pg.waitForTimeout(500);
      const fit = await noHScroll(pg); ok(`Responsive ${w}px ${route}: no horizontal overflow`, fit);
      if (w === 375) await pg.screenshot({ path: SHOTS + '/resp-375' + route.replace(/\//g, '_') + '.png', fullPage: true });
      await pg.context().close();
    }
  }
  console.log('JS errors:', errors.length, errors.slice(0, 5));
  console.log('unmatched API calls:', [...new Set(unmatched)]);
  console.log(JSON.stringify({ passed: results.filter((r) => r.pass).length, failed: results.filter((r) => !r.pass).map((r) => r.name) }));
  await browser.close(); srv.close();
})().catch((e) => { console.error('SCRIPT ERROR', e); process.exit(1); });
