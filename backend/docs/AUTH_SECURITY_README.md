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

## OTP verification (e-mail active, mobile ready but off)

Signup creates the account as unverified and sends a 6-digit code. No token is issued until every enabled channel is verified, and `login` refuses an unverified account (`403 NOT_VERIFIED`, and a fresh code is sent after a correct password).

| Setting | Default | Meaning |
| --- | --- | --- |
| `EMAIL_OTP_ENABLED` | `true` | E-mail code through Nodemailer (`SMTP_URL`). With no `SMTP_URL` in development the code is printed in the terminal. |
| `MOBILE_OTP_ENABLED` | `false` | SMS code. Needs `SMS_PROVIDER` (`console` for development, `twilio`) plus `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`. Numbers without `+` get `SMS_DEFAULT_COUNTRY_CODE` (default `+91`). |
| `OTP_TTL_MINUTES` / `OTP_MAX_ATTEMPTS` | `10` / `5` | Code lifetime and wrong guesses allowed per code. |
| `OTP_RESEND_COOLDOWN_SECONDS` / `OTP_MAX_SENDS_PER_HOUR` | `60` / `5` | Resend limits per account and channel. |

**To activate mobile OTP:** set `MOBILE_OTP_ENABLED=true` and the SMS provider variables, restart the backend. The Angular verify page shows the mobile box by itself; no front-end change is needed. Accounts that signed up earlier with a phone number are asked to verify it at their next login. Accounts created before OTP existed (no flag stored) are never locked out.

**Safeguards:** only an HMAC of the code is stored (keyed with `JWT_SECRET`); every guess is counted atomically before the comparison; a code works once; all failures return the same message; resend always answers the same for unknown e-mails; verify/resend are rate limited per IP; if the first e-mail cannot be sent the signup is rolled back. Add a different SMS provider in `src/services/sms.ts`.
