## Local setup

For the combined application, run the Angular frontend separately at `http://localhost:4200`; configure `CORS_ORIGINS=http://localhost:4200`.

Prerequisites: Node 22+, Docker (or a MongoDB Atlas cluster). MongoDB must be a replica set because registration uses transactions.

```bash

cd backend
npm install
cp .env.example .env          # set JWT_SECRET to 32+ random characters
docker compose up -d --wait   # single-node replica set on 127.0.0.1:27017
npm run db:indexes            # create collections and indexes
npm run db:seed               # demo data and test accounts (development only)
npm run dev                   # API on http://localhost:4000, health at /health
npm test                      # 31 tests; downloads a temporary MongoDB on first run
```

Without `SMTP_URL` no email is sent; a line with the subject is printed. `SMTP_URL` is required in production.

### Test credentials (created by `npm run db:seed`, development only)

| Role           | Email             | Password        |
| -------------- | ----------------- | --------------- |
| Organization   | demo@example.com  | Demo@12345      |
| Platform admin | admin@example.com | Admin@123456789 |

Demo public event: `GET /api/v1/public/events/demo-tech-meetup`. Never seed or keep these accounts in production.
Create a real admin with `ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run admin:create`.

## Deploy on Vercel (quick guide)

`vercel.json` + `api/index.ts` run the Express app as one serverless function (region `bom1`, 30 s) and register a daily cron (`/api/v1/cron/maintenance`, 03:00 UTC). Longer guide: `docs/VERCEL_DEPLOYMENT_README.md`.

1. **MongoDB Atlas**: free cluster, database user, Network Access `0.0.0.0/0`. Copy the `mongodb+srv://...` string.
2. Vercel > **Add New Project** > import the repository > **Root Directory: `backend`** > Framework Preset: **Other**.
3. Add environment variables:

| Variable                                                                                       | Value                                                                                      |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `NODE_ENV`                                                                                     | `production`                                                                               |
| `MONGODB_URI`                                                                                  | Atlas connection string                                                                    |
| `JWT_SECRET`                                                                                   | 48+ random chars                                                                           |
| `CORS_ORIGINS`                                                                                 | frontend origin, e.g. `https://eventforge.vercel.app` (exact, comma separated for several) |
| `STORAGE`                                                                                      | `cloudinary` (Vercel disk is read-only)                                                    |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` / `CLOUDINARY_FOLDER` | from the Cloudinary dashboard                                                              |
| `SMTP_URL`, `MAIL_FROM`                                                                        | e.g. `smtps://user:pass@smtp.gmail.com:465` (empty = e-mails only logged)                  |
| `CRON_SECRET`                                                                                  | 16+ random chars (Vercel Cron sends it automatically)                                      |
| `TRUST_PROXY`                                                                                  | `1`                                                                                        |
| `AUTO_INDEX`                                                                                   | `on` first, then `off`                                                                     |

4. Deploy and open `https://<backend>.vercel.app/health`.
5. Once, from your computer with the Atlas `MONGODB_URI` (and `ADMIN_EMAIL`, `ADMIN_PASSWORD`) in a local `.env`: `npm ci && npm run db:indexes && npm run admin:create`.
6. After the frontend is deployed, put its URL in `CORS_ORIGINS` and **redeploy** (env changes apply to new deployments only).
7. Check: `BASE_URL=https://<backend>.vercel.app npm run smoke`.

| Problem                               | Fix                                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `503 Service temporarily unavailable` | Start-up failed: see function logs; wrong `MONGODB_URI`, Atlas IP not allowed, or `JWT_SECRET` under 32 chars |
| CORS error in the browser             | `CORS_ORIGINS` must equal the frontend origin exactly; redeploy                                               |
| Image upload fails                    | `STORAGE=cloudinary` with all three Cloudinary values                                                         |
| No confirmation e-mail                | `SMTP_URL` empty/wrong; failures are retried by the daily cron (Hobby plan: once a day)                       |

## Database schema

```mermaid
erDiagram
  Organization ||--o{ Event : owns
  Event ||--|| LandingPage : has
  Event ||--|| RegistrationForm : has
  Event ||--o{ TicketCategory : offers
  Event ||--o{ Registration : receives
  TicketCategory ||--o{ Registration : "booked as"
  Organization ||--o{ Upload : uploads
  PlatformAdmin ||--o{ AuditLog : performs
```

LandingPage embeds `sections[]`, RegistrationForm embeds `fields[]`, Registration embeds `answers[]` with a snapshot of each field.
Details and indexes are in `docs/DATABASE_README.md`.

## Deployment and smoke test

Vercel: follow `docs/VERCEL_DEPLOYMENT_README.md`. Other hosts and checklist: `docs/TESTING_DEPLOYMENT_SUBMISSION_README.md`. After deploying: `BASE_URL=https://your-api npm run smoke`.

### Contact messages

- `POST /api/v1/public/contact` — public contact form submission (rate-limited, Zod-validated, persisted in MongoDB).
- `GET /api/v1/admin/contact-messages` — admin-only paginated inbox with total and unread counts.
- `PATCH /api/v1/admin/contact-messages/:id/status` — admin-only status update (`read`, `replied`, `archived`).

Messages are stored in the `contactmessages` collection. No email delivery is assumed; database persistence is the source of truth and messages are visible in the admin dashboard.

