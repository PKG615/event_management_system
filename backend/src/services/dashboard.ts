/**
 * FILE: Numbers for the organization dashboard.
 */
import { trusted } from 'mongoose';
import { Event, Registration } from '../models/index.js';
import { eventDto } from './contract.js';

const today = () => new Date(new Date().toISOString().slice(0, 10));
const mine = (orgId: string) => ({ organizationId: orgId, deletedAt: null });

/**
 * WHAT:  Total events, active (published, upcoming, not cancelled) events and total registrations.
 * WHY:   Dashboard cards.
 * WHERE: GET /dashboard/summary.
 */
export async function summary(orgId: string) {
  const events = await Event.find(mine(orgId)).select('publicationStatus cancelledAt eventDate registeredCount').lean();
  const t = today();
  return {
    totalEvents: events.length,
    activeEvents: events.filter((e) => e.publicationStatus === 'published' && !e.cancelledAt && e.eventDate >= t).length,
    totalRegistrations: events.reduce((sum, e) => sum + e.registeredCount, 0),
  };
}

/**
 * WHAT:  Up to 50 upcoming or past events.
 * WHY:   Dashboard lists.
 * WHERE: GET /dashboard/events.
 */
export async function eventsByPeriod(orgId: string, period: 'upcoming' | 'past') {
  const filter = { ...mine(orgId), eventDate: trusted(period === 'upcoming' ? { $gte: today() } : { $lt: today() }) };
  return Event.find(filter).sort({ eventDate: period === 'upcoming' ? 1 : -1 }).limit(50)
    .select('name slug eventDate startTime category mode venueOrLocation bannerUrl publicationStatus registrationStatus cancelledAt registeredCount maxRegistrations').lean()
    .then((rows) => rows.map(eventDto));
}

/**
 * WHAT:  Latest 10 registrations across all events with event name.
 * WHY:   Recent activity widget.
 * WHERE: GET /dashboard/recent-registrations.
 */
export async function recentRegistrations(orgId: string) {
  const ids = (await Event.find(mine(orgId)).select('_id').lean()).map((e) => e._id);
  const rows = await Registration.find({ eventId: trusted({ $in: ids }) }).sort({ registeredAt: -1 }).limit(10)
    .select('registrationCode eventId ticketCategoryId participantName participantEmail participantPhone status registeredAt confirmation').lean();
  const names = new Map((await Event.find({ _id: trusted({ $in: rows.map((r) => r.eventId) }) }).select('name').lean()).map((e) => [String(e._id), e.name]));
  return rows.map((r) => ({
    id: String(r._id), registrationCode: r.registrationCode, eventId: String(r.eventId), eventName: names.get(String(r.eventId)) ?? '',
    ticketCategoryId: String(r.ticketCategoryId), ticketCategoryName: '', participantName: r.participantName, participantEmail: r.participantEmail,
    participantPhone: r.participantPhone ?? '', registeredAt: r.registeredAt, status: r.status, emailStatus: r.confirmation?.status ?? 'pending',
  }));
}
