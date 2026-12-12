# API contract

Base path `/api/v1`. Implemented endpoints, error codes and behavior. Paths follow the suggested contract, with a few additions.

## API (all under `/api/v1`, JSON; uploads are multipart)

Errors always look like `{ "error": { "code", "message", "details?" } }`, with no stack traces.

| Code | HTTP |
|---|---|
| INVALID, INVALID_TICKET | 400 |
| UNAUTHENTICATED | 401 |
| FORBIDDEN (organization token on an admin route) | 403 |
| NOT_FOUND (also other organizations' resources) | 404 |
| CONFLICT (incl. duplicate email), SLUG_CONFLICT, CLOSED, SOLD_OUT | 409 |
| RATE_LIMITED | 429 |
| UPLOAD_FAILED | 502 |

**Auth** (`Authorization: Bearer <token>`): `POST /auth/signup`, `/auth/login`, `/auth/logout` (revokes all tokens), `GET /auth/me`.
OTP verification (no token needed): `POST /auth/otp/verify` `{ email, channel: "email"|"phone", code }`, `POST /auth/otp/resend` `{ email, channel }`. With OTP on, `signup` returns `{ verificationRequired: true, email, channels, resendAfterSeconds }` and no token; `login` of an unverified account answers `403 NOT_VERIFIED` with the same data in `error.details`. See AUTH_SECURITY_README.md.
Signup takes name, email, phone, password, description; the logo is uploaded afterwards (`POST /uploads`) and set with `PATCH /organizations/me`.

**Organization**: `GET|PATCH /organizations/me`, `POST /uploads` (PNG, JPEG or WebP, up to 2 MB, type checked from file bytes, random filenames)

**Dashboard**: `GET /dashboard/summary`, `/dashboard/events?period=upcoming|past`, `/dashboard/recent-registrations`

**Events**: `GET|POST /events`, `GET|PATCH|DELETE /events/:id`, `POST /:id/cancel`, `/publish`, `/unpublish`, `/close-registrations`,
`PATCH /:id/status`, `PUT /:id/capacity`, `GET /:id/analytics`, `GET /:id/preview`,
`GET|PUT /:id/landing-page`, `POST /:id/landing-page/preview`, `GET|PUT /:id/registration-form`, `POST /:id/registration-form/validate`,
`GET|POST /:id/tickets`, `PATCH|DELETE /:id/tickets/:ticketId`

**Participants**: `GET /events/:id/participants` (`search`, `ticketCategoryId`, `status`, `from`, `to`, `page`, `limit`),
`GET /events/:id/participants/export?format=csv` (same filters), `GET /events/:id/participants/:registrationId`,
`POST /events/:id/participants/:registrationId/cancel`

**Public** (no login): `GET /public/events/:slug`, `POST /public/events/:slug/registrations`, `GET /public/registrations/:code`

**Admin** (separate login and token role): `POST /admin/auth/login`, `/admin/auth/logout`, `GET /admin/overview`,
`GET /admin/analytics/registrations`, `GET /admin/organizations`, `PATCH /admin/organizations/:id/status`,
`GET /admin/events`, `POST /admin/events/:id/takedown`
