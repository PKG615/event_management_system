# Deploying to Vercel

Order of work: **1 Atlas, 2 Email, 3 Repo and project, 4 Blob storage, 5 Environment variables, 6 Deploy, 7 Admin account, 8 Smoke test.**
The API runs as one Vercel serverless function (`api/index.ts`); `vercel.json` sends every path to it.

## What is different on Vercel

| Local / Docker | On Vercel | How the project handles it |
|---|---|---|
| Long-running server | Short-lived functions | `api/index.ts` boots once per warm instance and reuses the database connection |
| Local `uploads/` folder | No persistent disk | Uploads go to **Vercel Blob** when `BLOB_READ_WRITE_TOKEN` is set |
| Timers for email retry and cleanup | No background timers | **Vercel Cron** calls `GET /api/v1/cron/maintenance` |
| Fire-and-forget confirmation email | Function may freeze after replying | Sent with `waitUntil`, so it finishes after the response |
| Rate limits kept in memory | Many instances, no shared memory | Limits apply per instance only (see Known limits) |

## 1. MongoDB Atlas

1. Create a cluster. The free M0 tier works and is a replica set, which transactions need. Choose AWS Mumbai (`ap-south-1`) to match the function region `bom1` in `vercel.json`. Change `regions` there if you pick another.
2. Database Access: create a user with the **readWrite** role on `event_platform` only.
3. Network Access: allow `0.0.0.0/0`. Vercel functions have no fixed IP on standard plans, so the password and the user's narrow role are your protection.
4. Copy the connection string and put the database name in it:
   `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/event_platform?retryWrites=true&w=majority`

## 2. Email (SMTP)

Pick any SMTP provider. For testing use a sandbox such as Mailtrap. Build `SMTP_URL` as
`smtps://USERNAME:PASSWORD@HOST:465` (URL-encode special characters in the password). `SMTP_URL` is **required** in production.
Set `MAIL_FROM` to an address your provider allows.

## 3. Repository and Vercel project

1. Push this folder to GitHub (`.env` is git-ignored; never commit it).
2. Vercel → Add New → Project → import the repository.
3. Framework Preset: **Other**. Root Directory: the repository root. Build Command: `npm run build` (type check). Leave Output Directory empty. Node version comes from `engines` (22.x).

## 4. Blob storage (uploads)

Vercel project → Storage → Create → **Blob** → connect it to the project. This adds `BLOB_READ_WRITE_TOKEN` automatically.
Without it, uploads fail with `UPLOAD_FAILED` because the function's disk is read-only.

## 5. Environment variables (Project → Settings → Environment Variables)

| Variable | Value | Required |
|---|---|---|
| `MONGODB_URI` | Atlas string from step 1 | Yes |
| `JWT_SECRET` | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` | Yes |
| `SMTP_URL` | From step 2 | Yes |
| `MAIL_FROM` | `Events <no-reply@yourdomain.com>` | Yes |
| `CORS_ORIGINS` | Your frontend origin(s), comma separated, for example `https://app.example.com` | Yes |
| `BLOB_READ_WRITE_TOKEN` | Added by the Blob store | Yes, for uploads |
| `CRON_SECRET` | 16+ random characters. Vercel sends it to the cron route automatically | Yes, for cron |
| `TOKEN_TTL` | For example `8h` | No |
| `AUTO_INDEX` | `on` first, `off` after the first deploy | No |

Vercel sets `NODE_ENV=production` and the proxy setting itself. Use separate values for Preview and Production.
Never put secrets in variables that start with a public prefix.

## 6. Deploy

Click Deploy (or push to the main branch). On the first request the function creates the collections and indexes, including the
unique ones that stop duplicate emails and duplicate registrations. After the first successful request, set `AUTO_INDEX=off` and redeploy
to skip that check on cold starts. If you change a model's indexes later, set it back to `on` for one deploy, or run `npm run db:indexes` locally with the Atlas URI.

## 7. Admin account

Do **not** run the seed on production. Create the platform admin from your computer:

```bash
MONGODB_URI='mongodb+srv://...' ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-password-12+' npm run admin:create
```

## 8. Smoke test

```bash
BASE_URL=https://YOUR-PROJECT.vercel.app npm run smoke
# optional: SMOKE_EMAIL=... SMOKE_PASSWORD=... SMOKE_SLUG=... for a real organization and published event
```

Then check by hand: sign up, upload an image (the URL should be an `https://...blob.vercel-storage.com/...` link), create and publish an event,
register as a visitor and confirm the email arrives.

## Cron

`vercel.json` runs the maintenance route daily at 03:00 UTC, which fits the free Hobby plan. It retries failed confirmation emails
and deletes uploads older than a day that nothing uses. Failed emails are also retried by the route's backoff rules, so on Hobby a failed
email may wait up to a day. On a Pro plan change the schedule to `*/5 * * * *`. To test it:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://YOUR-PROJECT.vercel.app/api/v1/cron/maintenance
```

## Known limits on Vercel

- **Rate limiting is per instance.** Under load, several instances each keep their own counters, so limits are looser than configured.
  Add Vercel Firewall rate-limit rules for `/api/v1/auth/*`, `/api/v1/admin/auth/login` and `/api/v1/public/*`.
- **Deployment Protection** is on for preview deployments by default, so previews answer 401 to the public. Use the production domain,
  or turn protection off for this project.
- **Request body limit:** Vercel rejects bodies over about 4.5 MB. Uploads are capped at 2 MB, so this is fine.
- **Cold starts** add roughly a second (database connect, plus the index check while `AUTO_INDEX=on`).
- **Connections:** each instance uses at most 5 database connections. Atlas M0 allows 500, so very high traffic needs a bigger tier.
- **Function time:** 30 seconds per request (`maxDuration`).
- **Custom domain:** add it in Vercel, then update `CORS_ORIGINS` and any links you share.

## What was and was not verified

Verified here: the exact `api/index.ts` file served over HTTP against a real MongoDB 8.0 replica set (boot, connection reuse,
index creation, signup, auth, cron authentication), the compiled ESM output loading under Node 22, and the full test suite.
Not verified here: an actual Vercel deployment, Vercel Blob uploads, Vercel Cron triggers and a real SMTP send, because they need your accounts.
