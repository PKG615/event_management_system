/**
 * FILE: CSV export of participants.
 */
import { Registration, RegistrationForm, TicketCategory } from '../models/index.js';
import { getOwnedEvent } from './events.js';
import { buildFilter, type Filters } from './registrations.js';

/**
 * WHAT:  Escapes one CSV cell and neutralises =,+,-,@ prefixes.
 * WHY:   Prevents spreadsheet formula injection from attendee input.
 * WHERE: exportRegistrationsCsv.
 */
function cell(value: unknown): string {
  let s = value instanceof Date ? value.toISOString().slice(0, 10)
    : value && typeof value === 'object' && !Array.isArray(value) && 'url' in value ? String((value as { url: unknown }).url)
    : Array.isArray(value) ? value.join('; ')
    : value === undefined || value === null ? '' : String(value);
  // Stops spreadsheet apps from running participant input as a formula.
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * WHAT:  Builds the CSV: fixed columns + one column per form field ever answered.
 * WHY:   Removed form fields still appear for old registrations.
 * WHERE: GET participants/export.
 */
export async function exportRegistrationsCsv(orgId: string, eventId: string, filters: Filters = {}): Promise<string> {
  const event = await getOwnedEvent(orgId, eventId);
  const [form, tickets, registrations] = await Promise.all([
    RegistrationForm.findOne({ eventId: event._id }).lean(),
    TicketCategory.find({ eventId: event._id }).lean(),
    Registration.find(buildFilter(event._id, filters)).sort({ registeredAt: 1 }).lean(),
  ]);
  const ticketName = new Map(tickets.map((t) => [String(t._id), t.name]));

  // One column per field ever answered, including fields since removed from the form.
  const columns = new Map<string, string>();
  for (const f of form?.fields ?? []) columns.set(String(f._id), f.label);
  for (const r of registrations) {
    for (const a of r.answers) if (!columns.has(String(a.fieldId))) columns.set(String(a.fieldId), a.fieldLabel);
  }

  const header = ['Registration ID', 'Name', 'Email', 'Phone', 'Ticket', 'Status', 'Registered At', ...columns.values()];
  const rows = registrations.map((r) => {
    const byField = new Map(r.answers.map((a) => [String(a.fieldId), a]));
    return [
      r.registrationCode, r.participantName, r.participantEmail, r.participantPhone,
      ticketName.get(String(r.ticketCategoryId)), r.status, r.registeredAt.toISOString(),
      ...[...columns.keys()].map((id) => {
        const a = byField.get(id);
        return a?.fieldType === 'date' ? new Date(a.value as Date) : a?.value;
      }),
    ];
  });
  return [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}
