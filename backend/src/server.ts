/**
 * FILE: Process entry point for local development, Docker and any long-running host (npm run dev / npm start).
 * Vercel uses api/index.ts instead.
 */
import { loadConfig } from "./config.js";
import { connect, disconnect } from "./db.js";
import { createApp } from "./app.js";
import { checkMailer, createMailer, retryPending } from "./services/notifications.js";
import { createStorage, verifyCloudinary } from "./services/storage.js";
import { cleanupOrphans } from "./services/uploads.js";
import dotenv from "dotenv";
dotenv.config({ path: ".env" });
/**
 * WHAT:  Loads config, connects to MongoDB, builds mailer + storage and starts listening.
 * WHY:   Single place that wires everything together for a normal server.
 * WHERE: npm run dev / npm start.
 */
const config = loadConfig();
try {
  await connect();
} catch (error) {
  // A readable message instead of a raw stack trace when MongoDB is not reachable.
  console.error(`Cannot connect to MongoDB: ${(error as Error).message}`);
  // console.error('Check MONGODB_URI in backend/.env, that MongoDB is running (or the Atlas IP allow list), and the username/password.');
  process.exit(1);
}
const sendMail = createMailer(config.smtpUrl);
{
  const mail = await checkMailer(config.smtpUrl);
  if (mail.ok) console.log("Email: SMTP connected, verification codes will be e-mailed");
  else if (!config.smtpUrl)
    console.warn("WARNING: SMTP is not configured (SMTP_URL or SMTP_HOST/SMTP_USER/SMTP_PASS in backend/.env). Verification codes are only PRINTED in this terminal and nobody receives an e-mail.");
  else
    console.error(`WARNING: cannot reach the SMTP server (${mail.reason}). Verification e-mails will fail until SMTP settings in backend/.env are correct.`);
}
const storage = createStorage(config);
console.log(`Image storage: ${config.storage}`);
if (config.storage === "cloudinary") {
  const check = await verifyCloudinary(
    config.cloudinaryCloudName!,
    config.cloudinaryApiKey!,
    config.cloudinaryApiSecret!,
  );
  if (check.ok)
    console.log(
      `Cloudinary connected (cloud "${config.cloudinaryCloudName}", folder "${config.cloudinaryFolder}")`,
    );
  else
    console.error(
      `WARNING: Cloudinary check failed (${check.reason}). Uploads will fail until CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET in backend/.env are correct.`,
    );
}
const PORT = Number(process.env.PORT) || config.port;

const server = createApp({ config, sendMail, storage }).listen(
  PORT,
  "0.0.0.0",
  () => console.log(`API running on port ${PORT}`),
);

/**
 * WHAT:  Small helper that runs an async job on an interval and logs failures.
 * WHY:   A failing background job must never crash the server.
 * WHERE: Used for the email-retry and orphan-upload cleanup timers below.
 */
const every = (ms: number, job: () => Promise<unknown>) =>
  setInterval(
    () => job().catch((e) => console.error("Background job failed", e)),
    ms,
  );
/**
 * WHAT:  Two background jobs: retry pending confirmation e-mails every minute, delete unused uploads every 6 hours.
 * WHY:   Emails are sent after the response, so failures need a retry loop; abandoned uploads would otherwise pile up in Cloudinary/disk.
 * WHERE: services/notifications.ts retryPending, services/uploads.ts cleanupOrphans.
 */
const timers = [
  every(60_000, () => retryPending(sendMail, config.mailFrom)),
  every(6 * 3_600_000, () => cleanupOrphans(storage)),
];

/**
 * WHAT:  Graceful shutdown on SIGINT/SIGTERM.
 * WHY:   Stops timers and closes the DB so deploys do not cut requests in half.
 * WHERE: Docker stop, Ctrl+C.
 */
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    timers.forEach(clearInterval);
    server.close(() => void disconnect());
  });
}
