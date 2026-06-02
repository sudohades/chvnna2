import process from "node:process";

// Server-only config. The .server.ts suffix prevents Vite from bundling
// this file into the client — values here never reach the browser.
//
// On Cloudflare Workers, env binds at REQUEST time. Module-scope reads
// (e.g. `const x = process.env.X`) resolve to undefined — always read
// process.env INSIDE a function or handler.
//
// When to use which env-access pattern:
//   - .server.ts module (this file): server-only helpers reused across
//     handlers. Wrap reads in a function so they run per-request.
//   - inline process.env inside a createServerFn handler: one-off reads
//     not reused elsewhere.
//   - import.meta.env.VITE_FOO: PUBLIC config readable from both client
//     and server (analytics IDs, public URLs). Define in .env with the
//     VITE_ prefix. Never put secrets here — they ship to the browser.

export function getServerConfig() {
  const databaseUrl = process.env.DATABASE_URL;
  const databaseSslMode = process.env.DATABASE_SSL_MODE ?? "require";
  const databaseSchema = process.env.DATABASE_SCHEMA ?? "public";
  const databaseMaxPoolSize = Number(process.env.DATABASE_MAX_POOL_SIZE ?? "10");
  const chamaBaseBonusBps = Number(process.env.CHAMA_BASE_BONUS_BPS ?? "200");
  const chamaMemberStepBps = Number(process.env.CHAMA_MEMBER_STEP_BPS ?? "25");
  const chamaMemberThreshold = Number(process.env.CHAMA_MEMBER_THRESHOLD ?? "3");
  const chamaPooledStepBps = Number(process.env.CHAMA_POOLED_STEP_BPS ?? "10");
  const chamaPooledThresholdKes = Number(process.env.CHAMA_POOLED_THRESHOLD_KES ?? "2500");
  const chamaMaxBonusBps = Number(process.env.CHAMA_MAX_BONUS_BPS ?? "500");

  return {
    nodeEnv: process.env.NODE_ENV,
    databaseUrl,
    databaseSslMode,
    databaseSchema,
    databaseMaxPoolSize: Number.isFinite(databaseMaxPoolSize) && databaseMaxPoolSize > 0 ? databaseMaxPoolSize : 10,
    chamaBaseBonusBps: Number.isFinite(chamaBaseBonusBps) ? chamaBaseBonusBps : 200,
    chamaMemberStepBps: Number.isFinite(chamaMemberStepBps) ? chamaMemberStepBps : 25,
    chamaMemberThreshold: Number.isFinite(chamaMemberThreshold) && chamaMemberThreshold > 0 ? chamaMemberThreshold : 3,
    chamaPooledStepBps: Number.isFinite(chamaPooledStepBps) ? chamaPooledStepBps : 10,
    chamaPooledThresholdKes: Number.isFinite(chamaPooledThresholdKes) && chamaPooledThresholdKes > 0 ? chamaPooledThresholdKes : 2500,
    chamaMaxBonusBps: Number.isFinite(chamaMaxBonusBps) ? chamaMaxBonusBps : 500,
  };
}
