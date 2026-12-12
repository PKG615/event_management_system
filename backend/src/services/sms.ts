/**
 * FILE: SMS sender used for mobile OTP. Mobile OTP is switched off by default (MOBILE_OTP_ENABLED), so nothing here runs until you enable it.
 * Providers: "console" (prints the message, development only) and "twilio" (plain HTTPS call, no SDK needed).
 * To add another provider (MSG91, Fast2SMS, ...), add a branch in createSmsSender() that returns a function with the same shape.
 */
import type { Config } from '../config.js';

export type SendSms = (sms: { to: string; text: string }) => Promise<unknown>;

/**
 * WHAT:  Builds the SMS sending function for the configured provider.
 * WHY:   Same injection pattern as createMailer(): tests pass a fake, production passes a real provider.
 * WHERE: routes/auth.ts (default when createApp() gets no sendSms).
 */
export function createSmsSender(config: Pick<Config, 'sms'>): SendSms {
  const { provider, twilio } = config.sms;
  if (provider === 'twilio') {
    const { accountSid, authToken, from } = twilio;
    return async ({ to, text }) => {
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ To: to, From: from!, Body: text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`Twilio responded with HTTP ${response.status}`);
    };
  }
  return async ({ to, text }) => console.log(`[sms not sent: SMS_PROVIDER=console] to=${to}\n${text}`);
}

/**
 * WHAT:  Turns a phone number typed by a person ("98765 43210", "+1 (415) 555-0190") into E.164 (+919876543210).
 * WHY:   SMS providers only accept E.164. Numbers without a "+" get SMS_DEFAULT_COUNTRY_CODE.
 * WHERE: services/otp.ts before sending a mobile OTP.
 */
export function toE164(phone: string, defaultCountryCode: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (phone.trim().startsWith('+')) return `+${digits}`;
  return `${defaultCountryCode}${digits.replace(/^0+/, '')}`;
}
