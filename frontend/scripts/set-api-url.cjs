/**
 * Runs before the production build on Vercel (see vercel.json buildCommand).
 * Writes the backend origin from the API_URL environment variable into src/environments/environment.production.ts,
 * so the frontend never needs a code edit when the backend domain changes.
 * Local use: API_URL=https://my-backend.vercel.app npm run build
 */
const fs = require("fs");
const path = require("path");
const raw = (process.env.API_URL || "").trim().replace(/\/+$/, "");
const file = path.resolve(
  __dirname,
  "../src/environments/environment.production.ts",
);
if (!raw) {
  if (process.env.VERCEL) {
    console.error(
      "API_URL is not set. Add it in Vercel > Project > Settings > Environment Variables (e.g. https://eventforge-api.vercel.app).",
    );
    process.exit(1);
  }
  console.log(
    "API_URL not set: keeping the apiUrl already in environment.production.ts",
  );
  process.exit(0);
}
if (!/^https?:\/\/[^\s/]+$/.test(raw)) {
  console.error(`API_URL must be an origin only (no path), got: ${raw}`);
  process.exit(1);
}
fs.writeFileSync(
  file,
  `export const environment = {\n  production: true,\n  /** Written by scripts/set-api-url.cjs from the API_URL environment variable. */\n  apiUrl: '${raw}',\n};\n`,
);
console.log("apiUrl set to", raw);
