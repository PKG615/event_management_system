/**
 * FILE: CLI: creates the platform admin from ADMIN_EMAIL / ADMIN_PASSWORD, or RESETS the password if that admin already exists.
 * Run with `npm run admin:create`. Admins are never created through a public endpoint.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { connect, disconnect } from "../src/db.js";
import { createAdmin } from "../src/services/auth.js";
import { PlatformAdmin } from "../src/models/index.js";

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD)
  throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
if (ADMIN_PASSWORD.length < 12 || Buffer.byteLength(ADMIN_PASSWORD) > 72)
  throw new Error("Admin password must be 12 to 72 bytes long");
const email = ADMIN_EMAIL.trim().toLowerCase();

const conn = await connect();
console.log(`Database: ${conn.name}`);
const existing = await PlatformAdmin.findOne({ email }).select("_id");
if (existing) {
  // Same e-mail already exists: set the new password and sign out every old admin session.
  await PlatformAdmin.updateOne(
    { _id: existing._id },
    {
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      $inc: { tokenVersion: 1 },
    },
  );
  console.log("Admin already existed: password reset for", email);
} else {
  await createAdmin(email, ADMIN_PASSWORD);
  console.log("Admin created:", email);
}
await disconnect();
