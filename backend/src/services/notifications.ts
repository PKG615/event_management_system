/**
 * FILE: Confirmation e-mails: mailer factory, atomic claim-and-send and a retry loop.
 */
import nodemailer from 'nodemailer';
import { trusted } from 'mongoose';
import { Event, Registration, TicketCategory } from '../models/index.js';

/**
 * WHAT:  Maximum number of e-mail sending attempts per registration.
 * WHY:   Stops endless retries when SMTP is down.
 * WHERE: sendConfirmation() claim query in this file
 */
export const MAX_ATTEMPTS = 5;
export type SendMail = (mail: { from: string; to: string; subject: string; text: string; html?: string }) => Promise<unknown>;

/**
 * WHAT:  Real SMTP transport via Nodemailer, or a console logger when SMTP_URL is unset.
 * WHY:   Development works without an e-mail server.
 * WHERE: server.ts, api/index.ts.
 */
export function createMailer(smtpUrl: string | undefined): SendMail {
  if (smtpUrl) {
    // Time limits: a wrong host or blocked port must fail in seconds, not hang the signup request.
    const transport = nodemailer.createTransport({ url: smtpUrl, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 });
    return (mail) => transport.sendMail(mail);
  }
  // Development fallback: print instead of sending.
  // The body is printed too, so a verification code can be copied from the terminal while developing.
  return async (mail) => console.log(`[email not sent: SMTP_URL unset] to=${mail.to} subject=${mail.subject}\n${mail.text}`);
}

/**
 * WHAT:  Opens a test connection to the SMTP server and logs whether verification e-mails can really be sent.
 * WHY:   A wrong SMTP password or blocked port is the usual reason "no OTP arrives"; the log line names the cause at start-up.
 * WHERE: server.ts at start-up.
 */
export async function checkMailer(smtpUrl: string | undefined): Promise<{ ok: boolean; reason?: string }> {
  if (!smtpUrl) return { ok: false, reason: 'SMTP is not configured' };
  try {
    await nodemailer.createTransport({ url: smtpUrl, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 10_000 }).verify();
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: (error as Error).message };
  }
}

/**
 * Sends one pending confirmation. The claim is atomic, so two workers never send it at once.
 * A crash between sending and saving can lead to a second copy (at-least-once delivery).
 */
/**
 * WHAT:  Atomically claims one pending registration and e-mails it; on failure schedules an exponential-backoff retry.
 * WHY:   Two workers never send the same mail; failures never break a registration.
 * WHERE: After registration (defer) and retryPending().
 */
export async function sendConfirmation(send: SendMail, from: string, registrationId?: unknown): Promise<boolean> {
  const now = new Date();
  const reg = await Registration.findOneAndUpdate(
    {
      ...(registrationId ? { _id: registrationId } : {}),
      status: 'confirmed',
      'confirmation.status': trusted({ $in: ['pending', 'failed'] }),
      'confirmation.attempts': trusted({ $lt: MAX_ATTEMPTS }),
      'confirmation.nextAttemptAt': trusted({ $lte: now }),
    },
    // Push nextAttemptAt forward as a lease while sending.
    { $inc: { 'confirmation.attempts': 1 }, 'confirmation.nextAttemptAt': new Date(now.getTime() + 5 * 60_000) },
    { returnDocument: 'after' },
  );
  if (!reg) return false;
  try {
    const [event, ticket] = await Promise.all([
      Event.findById(reg.eventId).orFail(), TicketCategory.findById(reg.ticketCategoryId).orFail(),
    ]);
    await send({
      from,
      to: reg.participantEmail,
      subject: `Registration confirmed: ${event.name}`,
      text: [
        `Hello ${reg.participantName},`, '',
        `You are registered for ${event.name}.`,
        `Registration ID: ${reg.registrationCode}`,
        `Ticket: ${ticket.name}`,
        `Date: ${event.eventDate.toISOString().slice(0, 10)}, ${event.startTime} to ${event.endTime}`,
        `Venue: ${event.venueOrLocation ?? event.mode}`,
      ].join('\n'),
    });
    await Registration.updateOne({ _id: reg._id }, { 'confirmation.status': 'sent', $unset: { 'confirmation.lastError': 1 } });
  } catch (error) {
    const delayMinutes = 2 ** reg.confirmation!.attempts;
    await Registration.updateOne({ _id: reg._id }, {
      'confirmation.status': 'failed',
      'confirmation.lastError': String((error as Error).message).slice(0, 500),
      'confirmation.nextAttemptAt': new Date(Date.now() + delayMinutes * 60_000),
    });
    console.error(`Confirmation email failed for ${reg.registrationCode}`);
  }
  return true;
}

/**
 * WHAT:  Sends up to 50 due confirmations.
 * WHY:   Retries failed e-mails.
 * WHERE: server.ts timer, routes/cron.ts.
 */
export async function retryPending(send: SendMail, from: string, batch = 50) {
  for (let i = 0; i < batch; i++) if (!(await sendConfirmation(send, from))) break;
}
