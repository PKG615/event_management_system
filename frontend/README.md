# EventForge frontend (Angular 21)

Angular 21 standalone-component app with Tailwind CSS and Angular Material icons. It talks to the backend REST API (`/api/v1`).

```bash
npm install
npm start        # http://localhost:4200
npm run build    # production build (needs internet for Google Fonts inlining)
```

Set the API address for local work in `src/environments/environment.ts` (`apiUrl`, default `http://localhost:4000`). For production builds it comes from the `API_URL` environment variable (see below).

## Structure
- `src/app/core/` - `api.client.ts` (one typed method per endpoint), `auth.store.ts` (organization and admin sessions), `auth.interceptor.ts` (token + image URL handling), `guards.ts`.
- `src/app/pages/` - home, auth, dashboard, organization profile, event editor / page builder / form builder / ticket manager / event operations, public event page, registration success (QR ticket), admin login and dashboard (reports moderation).
- `src/app/shared/` - `landing-renderer.ts` (public page + builder preview), workspace shell, event stepper.
- `src/shared/models.ts` - TypeScript types matching the API responses.

Every method and screen carries WHAT / WHY / WHERE comments. See the root `README.md` and `docs/API.md` for the API.

## Deploy on Vercel

`vercel.json` in this folder holds all settings (install, build, output folder, SPA rewrite, cache headers).

1. Vercel > **Add New Project** > import the repository > **Root Directory: `frontend`** > Framework Preset: **Other**.
2. Add one environment variable: `API_URL` = your deployed backend origin, e.g. `https://eventforge-api.vercel.app` (no `/api/v1`, no trailing slash).
3. Deploy. `scripts/set-api-url.cjs` writes `API_URL` into `src/environments/environment.production.ts` before `ng build`; the build stops with a clear message if it is missing.
4. Copy the frontend URL into the backend project's `CORS_ORIGINS` and redeploy the backend.

Local production build: `API_URL=https://your-backend npm run build`.

| Problem | Fix |
| --- | --- |
| Build: "API_URL is not set" | Add `API_URL` in the Vercel project and redeploy |
| 404 on page refresh (`/event/<slug>`) | Root Directory must be `frontend` so `vercel.json` rewrites are used |
| Browser CORS error | Frontend URL missing in backend `CORS_ORIGINS` (exact origin, redeploy backend) |

Browser smoke test (no backend needed, API is mocked): `npm run build:dev && npm run e2e:ui`.
