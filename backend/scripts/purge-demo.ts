/**
 * FILE: CLI: removes the demo data created by `npm run db:seed` so the dashboards only show real data.
 * Usage:  npm run db:purge-demo               (dry run: lists what would be deleted)
 *         npm run db:purge-demo -- --yes      (deletes demo@example.com organization, its events, tickets, forms, registrations, and the demo admin)
 *         npm run db:purge-demo -- --yes --email someone@example.com   (a different organization e-mail)
 */
import 'dotenv/config';
import * as db from '../src/index.js';

const args = process.argv.slice(2);
const confirmed = args.includes('--yes');
const at = args.indexOf('--email');
const orgEmail = (at >= 0 ? args[at + 1] : 'demo@example.com')?.toLowerCase();
if (!orgEmail) throw new Error('--email needs a value');

await db.connect();
const org = await db.Organization.findOne({ email: orgEmail }).select('_id name email').lean();
const events = org ? await db.Event.find({ organizationId: org._id }).select('_id name').lean() : [];
const eventIds = events.map((e) => e._id);
const demoAdmin = at < 0 ? await db.PlatformAdmin.findOne({ email: 'admin@example.com' }).select('_id email').lean() : null;

console.log(org ? `Organization: ${org.name} <${org.email}>, ${events.length} event(s)` : `No organization with e-mail ${orgEmail}`);
if (demoAdmin) console.log(`Demo admin: ${demoAdmin.email}`);
if (!confirmed) {
  console.log('Dry run only. Add --yes to delete.');
} else {
  if (org) {
    await Promise.all([
      db.Registration.deleteMany({ eventId: { $in: eventIds } }),
      db.TicketCategory.deleteMany({ eventId: { $in: eventIds } }),
      db.RegistrationForm.deleteMany({ eventId: { $in: eventIds } }),
      db.LandingPage.deleteMany({ eventId: { $in: eventIds } }),
      db.EventReport.deleteMany({ eventId: { $in: eventIds } }),
      db.Upload.deleteMany({ organizationId: org._id }),
      db.OtpChallenge.deleteMany({ organizationId: org._id }),
    ]);
    await db.Event.deleteMany({ organizationId: org._id });
    await db.Organization.deleteOne({ _id: org._id });
  }
  if (demoAdmin) await db.PlatformAdmin.deleteOne({ _id: demoAdmin._id });
  console.log('Deleted. Create your real admin with: npm run admin:create');
}
await db.disconnect();
