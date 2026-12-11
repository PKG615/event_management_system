# Backend rules

Event lifecycle, ticket and capacity rules, and the policies and assumptions the requirements left open.

## Event lifecycle and status model

- **Create** requires: name, description, category, date, start and end time (end after start), venue/location, mode (online/offline),
  organizer details, contact information, maximum registrations. No field may be blank. Banner and logo are uploaded or linked after creation.
- **Draft** is the starting state. **Publish** requires a banner, a logo and at least one ticket category.
- `publicationStatus`: draft, published, unpublished, taken_down (admin only; organizers cannot undo it).
- `registrationStatus`: open, closed, ended. A published event can be visible with registration closed.
- **Unpublish** hides the public page; the organizer keeps full access.
- **Cancel** is permanent: registration closes and the public page shows the event as cancelled. **No emails are sent to participants.**
- **Delete** is a soft delete: hidden everywhere, participant records kept, slug stays reserved.

## Ticket categories and capacity

All registrations are free; there is no payment flow. Each category has a quantity and **its own registration window** (per-category model).
`PUT /:id/capacity` sets the event maximum and can apply one window to every category at once.
`registrable = min(category quantity - confirmed, event maximum - confirmed)`. Cancelling a registration returns the seat.

Registration is accepted only when the event is published, open, not cancelled, its date has not passed, the category belongs to the event
and is inside its window, and both the category and the event have seats. The check and the seat allocation happen in one transaction
(conditional increments), so simultaneous requests cannot overbook. The public page shows `remaining` and a `status` per category:
`available`, `not_open_yet`, `ended`, `closed`, `sold_out` or `cancelled`. The server re-checks on submit.

## Policies and assumptions

- Dates are calendar dates; start and end times are plain `HH:mm` in the venue's local time. There is no per-event timezone. Registration windows and date filters use UTC; a date-only `to` filter includes the whole UTC day.
- Limits: names 200 characters, descriptions 10,000, up to 30 page sections, 50 form fields, 10 gallery images, images 2 MB.
- Promotional video links must be https YouTube, Vimeo or Loom links.
- One active registration per email per event; cancelling frees the email.
- Page sections accept only the types about, schedule, speakers, sponsors, venue, faqs, contact and custom, each with a validated content shape.
- Form field types: short_text, long_text, email, phone, number, dropdown, radio, checkbox (answers stored as an array), date.
