/**
 * FILE: One pending one-time-password per organization and channel (email or phone).
 * Only a keyed hash of the code is stored. MongoDB removes old rows by itself through the purgeAt TTL index.
 */
import { Schema, model } from 'mongoose';

export const OTP_CHANNELS = ['email', 'phone'] as const;
export type OtpChannel = (typeof OTP_CHANNELS)[number];

const schema = new Schema(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    channel: { type: String, enum: OTP_CHANNELS, required: true },
    target: { type: String, required: true }, // the address or number the code was sent to
    codeHash: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 }, // wrong guesses against the current code
    lastSentAt: { type: Date, required: true },
    sendWindowStart: { type: Date, required: true }, // start of the current hourly sending window
    sendCount: { type: Number, default: 1 }, // codes sent in that window
    purgeAt: { type: Date, required: true }, // TTL: row is deleted at this time
  },
  { timestamps: true },
);
schema.index({ organizationId: 1, channel: 1 }, { unique: true });
schema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

/**
 * WHAT:  Mongoose model for pending OTP codes.
 * WHY:   Lets codes expire, count wrong guesses and limit how often a code can be re-sent.
 * WHERE: services/otp.ts
 */
export const OtpChallenge = model('OtpChallenge', schema);
