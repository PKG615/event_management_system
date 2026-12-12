/**
 * FILE: One-time passwords for account verification: create, e-mail/SMS delivery, check and the "what is still unverified" rules.
 * Email OTP is active by default. Mobile OTP is fully implemented but only runs when MOBILE_OTP_ENABLED=true.
 */
import crypto from 'node:crypto';
import { trusted, type Types } from 'mongoose';
import type { Config } from '../config.js';
import { AppError } from '../errors.js';
import { Organization, OtpChallenge, type OtpChannel } from '../models/index.js';
import type { SendMail } from './notifications.js';
import { toE164, type SendSms } from './sms.js';

export interface OtpDeps { config: Config; sendMail: SendMail; sendSms: SendSms }
interface Account {
  _id: Types.ObjectId | string; name: string; email: string; phone?: string | null;
  emailVerified?: boolean | null; phoneVerified?: boolean | null;
}
export interface ChannelStatus { channel: OtpChannel; sentTo: string; verified: boolean }

/** a***@gmail.com */
export const maskEmail = (email: string) => {
  const [name = '', domain = ''] = email.split('@');
  return `${name.slice(0, 1)}${'*'.repeat(Math.max(2, name.length - 1))}@${domain}`;
};
/** ******3210 */
export const maskPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
};

/**
 * WHAT:  Lists the channels that apply to this account right now and whether each one is verified.
 * WHY:   One rule for signup, login and the verify page. A channel counts only when it is enabled in config (email: EMAIL_OTP_ENABLED, phone: MOBILE_OTP_ENABLED) and, for phone, the account has a number.
 *        Only an explicit `false` means "not verified": accounts created before OTP existed have no value and stay verified.
 * WHERE: routes/auth.ts
 */
export function verificationStatus(config: Config, account: Account) {
  const channels: ChannelStatus[] = [];
  if (config.otp.email.enabled) channels.push({ channel: 'email', sentTo: maskEmail(account.email), verified: account.emailVerified !== false });
  if (config.otp.phone.enabled && account.phone) channels.push({ channel: 'phone', sentTo: maskPhone(account.phone), verified: account.phoneVerified !== false });
  return { channels, complete: channels.every((c) => c.verified) };
}

const hashCode = (config: Config, account: Account, channel: OtpChannel, target: string, code: string) =>
  crypto.createHmac('sha256', config.jwtSecret).update(`${String(account._id)}:${channel}:${target}:${code}`).digest('hex');

const sameHash = (a: string, b: string) => {
  const x = Buffer.from(a, 'hex'), y = Buffer.from(b, 'hex');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/**
 * WHAT:  Creates a fresh code for one channel and sends it (e-mail through Nodemailer, SMS through the SMS provider).
 * WHY:   Enforces a resend cooldown and an hourly limit, stores only a keyed hash of the code, and replaces any older code.
 *        Returns { sent: false } instead of throwing when the cooldown or hourly limit applies.
 * WHERE: signup, login (unverified account) and the resend endpoint in routes/auth.ts.
 */
export async function issueOtp(deps: OtpDeps, account: Account, channel: OtpChannel): Promise<{ sent: boolean; resendAfterSeconds: number }> {
  const { config } = deps;
  const rules = config.otp;
  if (!rules[channel].enabled) throw new AppError('INVALID', 'This verification method is not enabled');
  const target = channel === 'email' ? account.email : account.phone;
  if (!target) throw new AppError('INVALID', 'No phone number is saved on this account');

  const now = new Date();
  const organizationId = account._id;
  const existing = await OtpChallenge.findOne({ organizationId, channel }).lean();
  if (existing) {
    const wait = existing.lastSentAt.getTime() + rules.resendCooldownSeconds * 1000 - now.getTime();
    if (wait > 0) return { sent: false, resendAfterSeconds: Math.ceil(wait / 1000) };
  }
  const windowOpen = !!existing && now.getTime() - existing.sendWindowStart.getTime() < 3_600_000;
  if (existing && windowOpen && existing.sendCount >= rules.maxSendsPerHour) {
    return { sent: false, resendAfterSeconds: Math.ceil((existing.sendWindowStart.getTime() + 3_600_000 - now.getTime()) / 1000) };
  }

  const code = crypto.randomInt(0, 10 ** rules.length).toString().padStart(rules.length, '0');
  const expiresAt = new Date(now.getTime() + rules.ttlMinutes * 60_000);
  const sendWindowStart = windowOpen ? existing!.sendWindowStart : now;
  const update = {
    target, codeHash: hashCode(config, account, channel, target, code), expiresAt, attempts: 0, lastSentAt: now,
    sendWindowStart, sendCount: windowOpen ? existing!.sendCount + 1 : 1,
    purgeAt: new Date(Math.max(expiresAt.getTime(), sendWindowStart.getTime() + 3_600_000)),
  };
  let challenge;
  try {
    // The filter on lastSentAt makes two simultaneous requests safe: only one of them matches.
    challenge = await OtpChallenge.findOneAndUpdate(
      existing ? { organizationId, channel, lastSentAt: existing.lastSentAt } : { organizationId, channel },
      { $set: update }, { upsert: !existing, returnDocument: 'after' },
    );
  } catch (error: any) {
    if (error?.code !== 11000) throw error;
  }
  if (!challenge) return { sent: false, resendAfterSeconds: rules.resendCooldownSeconds };

  try {
    if (channel === 'email') {
      await deps.sendMail({
        from: config.mailFrom, to: account.email,
        subject: `${code} is your EventForge verification code`,
        text: [`Hello ${account.name},`, '', `Your EventForge verification code is ${code}.`, `It expires in ${rules.ttlMinutes} minutes. Never share this code with anyone.`, '', 'If you did not create an account, you can ignore this email.'].join('\n'),
        html: `<div style="font-family:Arial,sans-serif;max-width:480px"><p>Hello ${escapeHtml(account.name)},</p><p>Your EventForge verification code is:</p><p style="font-size:30px;font-weight:700;letter-spacing:6px;margin:12px 0">${code}</p><p>It expires in ${rules.ttlMinutes} minutes. Never share this code with anyone.</p><p style="color:#64748b;font-size:12px">If you did not create an account, you can ignore this email.</p></div>`,
      });
    } else {
      await deps.sendSms({ to: toE164(target, config.sms.defaultCountryCode), text: `EventForge: your verification code is ${code}. It expires in ${rules.ttlMinutes} minutes. Do not share it.` });
    }
  } catch (error) {
    await OtpChallenge.deleteOne({ organizationId, channel }).catch(() => {});
    console.error(`OTP ${channel} delivery failed: ${(error as Error).message}`);
    throw new AppError('OTP_UNAVAILABLE', channel === 'email' ? 'We could not send the verification email. Please try again.' : 'We could not send the SMS. Please try again.');
  }
  return { sent: true, resendAfterSeconds: rules.resendCooldownSeconds };
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const BAD_CODE = 'That code is incorrect or has expired. Request a new one if needed.';

/**
 * WHAT:  Checks a code for one channel and marks that channel verified on the organization.
 * WHY:   Every try is counted before the comparison (atomically), so parallel guesses cannot beat the attempt limit. A correct code is deleted, so it works once.
 *        All failures give the same message, so nobody can tell which e-mails are registered.
 * WHERE: POST /auth/otp/verify
 */
export async function verifyOtp(config: Config, account: Account | null, channel: OtpChannel, code: string): Promise<void> {
  if (!config.otp[channel].enabled || !account) throw new AppError('INVALID', BAD_CODE);
  const now = new Date();
  const challenge = await OtpChallenge.findOneAndUpdate(
    { organizationId: account._id, channel, expiresAt: trusted({ $gt: now }), attempts: trusted({ $lt: config.otp.maxAttempts }) },
    { $inc: { attempts: 1 } }, { returnDocument: 'after' },
  ).select('+codeHash');
  if (!challenge || !sameHash(hashCode(config, account, channel, challenge.target, code), challenge.codeHash)) throw new AppError('INVALID', BAD_CODE);
  await OtpChallenge.deleteOne({ organizationId: account._id, channel });
  await Organization.updateOne({ _id: account._id }, { [`${channel}Verified`]: true, [`${channel}VerifiedAt`]: now });
}
