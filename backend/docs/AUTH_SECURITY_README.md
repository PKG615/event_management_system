# Authentication, authorization and security

Roles: `ORGANIZATION` and `PLATFORM_ADMIN` (separate collection, login and token role).

## Security summary

Cron route: `GET /api/v1/cron/maintenance` is disabled unless `CRON_SECRET` is set and requires `Authorization: Bearer <secret>` (constant-time compare).

Passwords hashed with bcrypt, never returned. Tokens expire after `TOKEN_TTL` (default 8 hours) and are revoked on logout or deactivation.
Organization id always comes from the verified token; every query filters by owner, and other organizations' ids return 404.
Admin uses a separate collection, login and role. Strict request validation; NoSQL operator injection blocked (`sanitizeFilter`).
Rate limits on signup, login, admin login, uploads, registration and confirmation lookup. Helmet headers, CORS limited to `CORS_ORIGINS`.
CSV export escapes values and neutralizes spreadsheet formulas. Participant data and tokens are not logged. `.env` is git-ignored.
Use HTTPS in deployment, set `TRUST_PROXY`, and give the database user access to this database only. Escape user content when rendering it in a frontend.

## Admin policy

- **Deactivated organization:** cannot log in, existing tokens stop working immediately, its public pages return 404 and registration is refused. Data is kept; activating restores everything.
- **Taken-down event:** public page and registration return 404. The organizer still sees it but cannot republish it. Every admin action is written to an audit log with a reason.
