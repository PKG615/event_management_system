import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import * as db from '../src/index.js';

let server: MongoMemoryReplSet;
const day = 86_400_000;
let n = 0;

before(async () => {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await db.connect(server.getUri('test'));
  for (const m of Object.values(mongoose.models)) await m.init();
});
after(async () => { await db.disconnect(); await server.stop(); });

const newOrg = async () => {
  const org = await db.createOrganization({ name: 'Org', email: `o${++n}@example.com`, password: 'password123' });
  return String(org._id);
};

async function setup({ capacity = 100, quantity = 100 } = {}) {
  const orgId = await newOrg();
  const event = await db.createEvent(orgId, {
    name: 'Meet', slug: `meet-${++n}`, mode: 'online', description: 'd', category: 'Tech', venueOrLocation: 'Online',
    organizerDetails: 'o', contactInformation: 'c', bannerUrl: 'https://example.com/b.png', eventLogoUrl: 'https://example.com/l.png', eventDate: new Date(Date.now() + 10 * day),
    startTime: '10:00', endTime: '12:00', maxRegistrations: capacity,
  });
  const eventId = String(event._id);
  const ticket = await db.createTicketCategory(orgId, eventId, {
    name: 'General', quantity, registrationStartAt: new Date(Date.now() - day), registrationEndAt: new Date(Date.now() + day),
  });
  await db.setStatus(orgId, eventId, { publicationStatus: 'published' });
  const reg = (extra: Partial<db.RegisterInput> = {}) =>
    db.register({ eventId, ticketCategoryId: ticket.id, name: 'A', email: `a${++n}@example.com`, ...extra });
  return { orgId, eventId, slug: event.slug, ticket, reg };
}

const code = (c: string) => (e: any) => e.code === c;
const counts = async (eventId: string, ticketId: string) => [
  (await db.Event.findById(eventId))!.registeredCount,
  (await db.TicketCategory.findById(ticketId))!.registeredCount,
  await db.Registration.countDocuments({ eventId }),
];

test('passwords are hashed and hidden; email is unique', async () => {
  const org = await db.createOrganization({ name: 'X', email: 'dup@example.com', password: 'password123' });
  assert.equal('passwordHash' in org, false);
  assert.equal((await db.Organization.findById(org._id).lean())!.passwordHash, undefined);
  await assert.rejects(db.createOrganization({ name: 'Y', email: 'DUP@example.com', password: 'password123' }), code('CONFLICT'));
  assert.ok(await db.verifyLogin('dup@example.com', 'password123'));
  assert.equal(await db.verifyLogin('dup@example.com', 'wrong-password'), null);
});

for (const [label, limits] of [['ticket quantity', { quantity: 5 }], ['event capacity', { capacity: 5 }]] as const) {
  test(`concurrent registrations never exceed ${label}`, async () => {
    const s = await setup(limits);
    const results = await Promise.allSettled(Array.from({ length: 30 }, () => s.reg()));
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 5);
    for (const r of results) if (r.status === 'rejected') assert.match(r.reason.code, /SOLD_OUT|CLOSED/);
    assert.deepEqual(await counts(s.eventId, s.ticket.id), [5, 5, 5]);
  });
}

test('invalid submissions leave no seat taken', async () => {
  const s = await setup();
  await db.updateForm(s.orgId, s.eventId, [
    { fieldKey: 'size', label: 'Size', fieldType: 'dropdown', options: ['S', 'M'], isRequired: true, displayOrder: 0 },
    { fieldKey: 'dob', label: 'DOB', fieldType: 'date', displayOrder: 1 },
  ]);
  for (const answers of [{}, { size: 'XL' }, { size: 'S', hacked: 1 }, { size: 'S', dob: '2026-02-30' }]) {
    await assert.rejects(s.reg({ answers }), code('INVALID'));
  }
  await assert.rejects(s.reg({ answers: { size: 'S' }, email: 'bad' }));
  assert.deepEqual(await counts(s.eventId, s.ticket.id), [0, 0, 0]);
});

test("a ticket from another event is rejected", async () => {
  const a = await setup();
  const b = await setup();
  await assert.rejects(a.reg({ ticketCategoryId: b.ticket.id }), code('INVALID_TICKET'));
  assert.deepEqual(await counts(a.eventId, a.ticket.id), [0, 0, 0]);
});

test('other organizations cannot read, edit or export', async () => {
  const s = await setup();
  const intruder = await newOrg();
  for (const attempt of [
    () => db.updateEvent(intruder, s.eventId, { name: 'x' }), () => db.listRegistrations(intruder, s.eventId),
    () => db.exportRegistrationsCsv(intruder, s.eventId), () => db.deleteEvent(intruder, s.eventId),
  ]) await assert.rejects(attempt, code('NOT_FOUND'));
});

test('updates cannot change ownership or counters, or cut capacity below sales', async () => {
  const s = await setup();
  await s.reg(); await s.reg();
  const updated = await db.updateEvent(s.orgId, s.eventId, { organizationId: await newOrg(), registeredCount: 0, name: 'New' });
  assert.equal(String(updated.organizationId), s.orgId);
  assert.equal(updated.registeredCount, 2);
  await assert.rejects(db.updateEvent(s.orgId, s.eventId, { maxRegistrations: 1 }), code('CONFLICT'));
  await assert.rejects(db.updateTicketCategory(s.orgId, s.eventId, s.ticket.id, { quantity: 1 }), code('CONFLICT'));
});

test('history survives form edits; CSV is escaped; search is literal', async () => {
  const s = await setup();
  await db.updateForm(s.orgId, s.eventId, [
    { fieldKey: 'tags', label: 'Tags', fieldType: 'checkbox', options: ['a', 'b'], displayOrder: 0 },
    { fieldKey: 'note', label: 'Note', fieldType: 'short_text', displayOrder: 1 },
  ]);
  await s.reg({ name: '=HYPERLINK("x")', answers: { tags: ['a', 'b'], note: 'hi, there' } });
  await db.updateForm(s.orgId, s.eventId, []);
  const csv = await db.exportRegistrationsCsv(s.orgId, s.eventId);
  assert.match(csv, /Tags,Note/);
  assert.match(csv, /a; b,"hi, there"/);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.equal((await db.listRegistrations(s.orgId, s.eventId, { search: 'hyperlink(' })).total, 1);
  assert.equal((await db.listRegistrations(s.orgId, s.eventId, { search: '.*' })).total, 0);
});

test('cancel frees the seat once', async () => {
  const s = await setup({ quantity: 1 });
  const first = await s.reg();
  await assert.rejects(s.reg(), code('SOLD_OUT'));
  await db.cancelRegistration(s.orgId, s.eventId, first.id);
  await assert.rejects(db.cancelRegistration(s.orgId, s.eventId, first.id), code('NOT_FOUND'));
  await s.reg();
  assert.deepEqual(await counts(s.eventId, s.ticket.id), [1, 1, 2]);
});

test('takedown hides the event and cannot be undone by the organizer', async () => {
  const s = await setup();
  assert.ok(await db.getPublicEvent(s.slug));
  await db.takeDownEvent(String(new mongoose.Types.ObjectId()), s.eventId, 'reported');
  await assert.rejects(db.getPublicEvent(s.slug), code('NOT_FOUND'));
  await assert.rejects(s.reg(), code('NOT_FOUND'));
  await assert.rejects(db.setStatus(s.orgId, s.eventId, { publicationStatus: 'published' }), code('CONFLICT'));
  assert.equal(await db.AuditLog.countDocuments({ targetId: s.eventId }), 1);
});

test('soft delete keeps participant records', async () => {
  const s = await setup();
  await s.reg();
  await db.deleteEvent(s.orgId, s.eventId);
  await assert.rejects(db.getPublicEvent(s.slug), code('NOT_FOUND'));
  assert.equal(await db.Registration.countDocuments({ eventId: s.eventId }), 1);
});
