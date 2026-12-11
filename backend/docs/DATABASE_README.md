# Database design (MongoDB)

Why MongoDB, entities, relationships and indexes.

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

LandingPage embeds `sections[]`; RegistrationForm embeds `fields[]`; Registration embeds `answers[]`
(each with a snapshot of field id, key, label and type, so old answers stay readable after form edits).

Key indexes: unique `Organization.email`, unique `Event.slug`, unique `Registration.registrationCode`,
unique `(eventId, participantEmail)` among confirmed registrations, `(eventId, registeredAt)`, `ticketCategoryId`, and `(eventId, name)` for tickets.

## Tech stack and reasons

| Part | Choice | Why |
|---|---|---|
| Runtime | Node.js 22, TypeScript, Express 5 | One language across the stack; strict types catch mistakes |
| Database | MongoDB 8 (Mongoose 9) | Forms, page sections and answers vary per event and are read with their parent, so embedding fits |
| Validation | zod (requests) + Mongoose (data) | Strict schemas reject unknown fields |
| Auth | bcrypt (cost 12), JWT (HS256, 8 h) with server-side revocation | Logout and deactivation take effect immediately |
| Email | nodemailer (any SMTP, e.g. Mailtrap sandbox) | Provider-neutral |
| Uploads | multer, MongoDB GridFS (`uploads.files` / `uploads.chunks`) | Files live with the data: no disk, works on several servers and serverless |
| Tests | node:test + supertest + real MongoDB | Concurrency tests need a real database |

Trade-offs: no foreign keys, so services check every reference; registration counters live on events and
tickets for atomic capacity checks, which means one busy event serializes its writes.
