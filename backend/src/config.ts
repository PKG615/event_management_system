/**
 * FILE: Environment configuration for the backend.
 * Reads process.env once, validates it and returns a typed, frozen-in-practice settings object.
 * Used by: server.ts (local/Docker), api/index.ts (Vercel) and tests, which pass their own env object.
 */
import path from "node:path";

/**
 * WHAT:  Parses and validates all environment variables (JWT secret, storage provider, Cloudinary keys, CORS, SMTP, ...).
 * WHY:   Failing fast at start-up with a clear message is better than failing later on the first upload or login.
 * WHERE: server.ts, api/index.ts, tests/*.test.ts. The returned Config is passed to createApp() and createStorage().
 */
export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === "production";
  const jwtSecret = env.JWT_SECRET ?? "";
  if (jwtSecret.length < 32)
    throw new Error("JWT_SECRET must be at least 32 characters");
  if (!/^[1-9]\d*[smhd]$/.test(env.TOKEN_TTL ?? "8h"))
    throw new Error("TOKEN_TTL must look like 15m, 8h or 7d");
  // SMTP can be given as one SMTP_URL, or as SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS (easier: no URL-encoding of the password).
  const smtpUrl = env.SMTP_URL || (env.SMTP_HOST
    ? `${Number(env.SMTP_PORT) === 465 ? "smtps" : "smtp"}://${env.SMTP_USER ? `${encodeURIComponent(env.SMTP_USER)}:${encodeURIComponent((env.SMTP_PASS ?? "").replace(/\s+/g, ""))}@` : ""}${env.SMTP_HOST}:${Number(env.SMTP_PORT) || 587}`
    : undefined);
  if (production && !smtpUrl)
    throw new Error("SMTP_URL (or SMTP_HOST, SMTP_USER and SMTP_PASS) is required in production: verification codes are sent by e-mail");
  // OTP verification: email is ON by default, mobile (SMS) is OFF until MOBILE_OTP_ENABLED=true.
  const flag = (value: string | undefined, fallback: boolean) =>
    value === undefined || value === '' ? fallback : ['true', '1', 'on', 'yes'].includes(value.toLowerCase());
  // E-mail verification is mandatory for every new organization in production; it can only be switched off in development/tests.
  const emailOtpEnabled = production ? true : flag(env.EMAIL_OTP_ENABLED, true);
  const mobileOtpEnabled = flag(env.MOBILE_OTP_ENABLED, false);
  const smsProvider = (env.SMS_PROVIDER || 'console') as 'console' | 'twilio';
  if (!['console', 'twilio'].includes(smsProvider)) throw new Error('SMS_PROVIDER must be console or twilio');
  const twilio = { accountSid: env.TWILIO_ACCOUNT_SID || undefined, authToken: env.TWILIO_AUTH_TOKEN || undefined, from: env.TWILIO_FROM || undefined };
  if (mobileOtpEnabled && smsProvider === 'twilio' && (!twilio.accountSid || !twilio.authToken || !twilio.from))
    throw new Error('TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM are required when MOBILE_OTP_ENABLED=true and SMS_PROVIDER=twilio');
  if (mobileOtpEnabled && production && smsProvider === 'console')
    throw new Error('Set SMS_PROVIDER=twilio before enabling MOBILE_OTP_ENABLED in production');
  const cronSecret = env.CRON_SECRET || undefined;
  if (cronSecret && cronSecret.length < 16)
    throw new Error("CRON_SECRET must be at least 16 characters");
  const blobToken = env.BLOB_READ_WRITE_TOKEN || undefined;
  const cloudinaryCloudName = env.CLOUDINARY_CLOUD_NAME || undefined;
  const cloudinaryApiKey = env.CLOUDINARY_API_KEY || undefined;
  const cloudinaryApiSecret = env.CLOUDINARY_API_SECRET || undefined;
  const cloudinaryFolder =
    (env.CLOUDINARY_FOLDER || "eventforge").replace(/^\/+|\/+$/g, "") ||
    "eventforge";
  // Default remains MongoDB GridFS unless a storage provider is explicitly selected.
  /**
   * WHAT:  Chooses where images are kept: mongo (GridFS), disk, blob (Vercel Blob) or cloudinary.
   * WHY:   One switch lets the same code run locally, on a VPS or on serverless without code changes.
   * WHERE: createStorage() in services/storage.ts reads config.storage.
   */
  const storage = env.STORAGE ?? (blobToken ? "blob" : "mongo");
  if (!["mongo", "disk", "blob", "cloudinary"].includes(storage))
    throw new Error("STORAGE must be mongo, disk, blob or cloudinary");
  if (storage === "blob" && !blobToken)
    throw new Error("BLOB_READ_WRITE_TOKEN is required when STORAGE=blob");
  if (
    storage === "cloudinary" &&
    (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret)
  )
    throw new Error(
      "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required when STORAGE=cloudinary",
    );
  return {
    production,
    storage: storage as "mongo" | "disk" | "blob" | "cloudinary",
    onVercel: !!env.VERCEL,
    cronSecret,
    blobToken,
    cloudinaryCloudName,
    cloudinaryApiKey,
    cloudinaryApiSecret,
    cloudinaryFolder,
    autoIndex: env.AUTO_INDEX !== "off",
    jwtSecret,
    tokenTtl: (env.TOKEN_TTL ?? "8h") as `${number}${"s" | "m" | "h" | "d"}`,
    port: Number(env.PORT) || 4000,
    corsOrigins: (env.CORS_ORIGINS ?? "http://localhost:4200")
      .split(",")
      .map((s) => s.trim()),
    // Public address of the Angular app. The ticket QR encodes a link under it, so a phone camera opens the ticket check page.
    publicAppUrl: (env.PUBLIC_APP_URL ?? (env.CORS_ORIGINS ?? "http://localhost:4200").split(",")[0]).trim().replace(/\/+$/, ""),
    uploadDir: path.resolve(env.UPLOAD_DIR ?? "uploads"),
    smtpUrl,
    /** "smtp" = real e-mails; "console" = codes are only printed in the backend terminal (development without SMTP). */
    emailDelivery: (smtpUrl ? "smtp" : "console") as "smtp" | "console",
    mailFrom: env.MAIL_FROM ?? "Events <no-reply@example.com>",
    trustProxy: Number(env.TRUST_PROXY) || (env.VERCEL ? 1 : 0),
    rateLimit: env.RATE_LIMIT !== "off",
    otp: {
      email: { enabled: emailOtpEnabled },
      phone: { enabled: mobileOtpEnabled },
      length: 6,
      ttlMinutes: Number(env.OTP_TTL_MINUTES) || 10,
      maxAttempts: Number(env.OTP_MAX_ATTEMPTS) || 5,
      resendCooldownSeconds: Number(env.OTP_RESEND_COOLDOWN_SECONDS) || 60,
      maxSendsPerHour: Number(env.OTP_MAX_SENDS_PER_HOUR) || 5,
    },
    sms: { provider: smsProvider, twilio, defaultCountryCode: env.SMS_DEFAULT_COUNTRY_CODE || '+91' },
  };
}

/**
 * WHAT:  Type of the object returned by loadConfig().
 * WHY:   Keeps every module that receives the config type-safe.
 * WHERE: http/context.ts, services/storage.ts, routes/*.
 */
export type Config = ReturnType<typeof loadConfig>;
