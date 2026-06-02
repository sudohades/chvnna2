/// <reference types="node" />

import { defineConfig } from "drizzle-kit";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

function loadEnvValue(key: string) {
  if (process.env[key]) {
    return process.env[key];
  }

  const envPath = resolve(process.cwd(), ".env");

  try {
    const contents = readFileSync(envPath, "utf8");
    for (const line of contents.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) {
        continue;
      }

      const [currentKey, ...rest] = trimmed.split("=");
      if (currentKey.trim() !== key) {
        continue;
      }

      return rest.join("=").trim();
    }
  } catch {
    return undefined;
  }

  return undefined;
}

const databaseUrl = loadEnvValue("DATABASE_URL");

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for drizzle-kit commands.");
}

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./src/lib/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
  strict: true,
  verbose: true,
});
