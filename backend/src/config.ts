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
  if (production && !env.SMTP_URL)
    throw new Error("SMTP_URL is required in production");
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
    uploadDir: path.resolve(env.UPLOAD_DIR ?? "uploads"),
    smtpUrl: env.SMTP_URL,
    mailFrom: env.MAIL_FROM ?? "Events <no-reply@example.com>",
    trustProxy: Number(env.TRUST_PROXY) || (env.VERCEL ? 1 : 0),
    rateLimit: env.RATE_LIMIT !== "off",
  };
}

/**
 * WHAT:  Type of the object returned by loadConfig().
 * WHY:   Keeps every module that receives the config type-safe.
 * WHERE: http/context.ts, services/storage.ts, routes/*.
 */
export type Config = ReturnType<typeof loadConfig>;
