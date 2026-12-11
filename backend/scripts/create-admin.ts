/**
 * FILE: CLI: creates the platform admin from ADMIN_EMAIL / ADMIN_PASSWORD. Run with `npm run admin:create`.
 * Admins are never created through a public endpoint.
 */
import "dotenv/config";
import { connect, disconnect } from '../src/db.js';
import { createAdmin } from '../src/services/auth.js';

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');
await connect();
await createAdmin(ADMIN_EMAIL, ADMIN_PASSWORD);
console.log('Admin created:', ADMIN_EMAIL);
await disconnect();
