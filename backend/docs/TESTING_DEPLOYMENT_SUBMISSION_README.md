# Testing, deployment and submission

What the automated tests cover and how to deploy and smoke test.

## Test plan coverage (`npm test`)

Tenant isolation on all 24 private event routes; auth and revocation; password hashing; landing page validation and preview; every form field type and
required/format checks; ticket windows, sold-out, full-event and expired cases; 20 simultaneous requests for 4 seats; duplicate submits; email failure and retry;
participant search, filters, export; uploads; event rules and publish checks; admin separation, deactivation and takedown.

## Deployment checklist

For Vercel use `docs/VERCEL_DEPLOYMENT_README.md`. Generic checklist:

Set `MONGODB_URI` (replica set or Atlas), a strong `JWT_SECRET`, `SMTP_URL`, `MAIL_FROM`, `CORS_ORIGINS` (frontend origin), `TRUST_PROXY`,
and a persistent `UPLOAD_DIR`; serve over HTTPS; run `npm run db:indexes`; create an admin with `npm run admin:create`; do not run the seed in production.
After deploying: `BASE_URL=https://your-api npm run smoke` (optionally with `SMOKE_EMAIL`, `SMOKE_PASSWORD`, `SMOKE_SLUG`).
