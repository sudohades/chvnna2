import postgres, { type Sql } from "postgres";

import { getServerConfig } from "./config.server";
import { dbSchema } from "./db/schema";

export interface DatabaseConfig {
  url: string;
  sslMode: string;
  schema: string;
  maxPoolSize: number;
}

export interface SqlExecutor {
  query<TRecord extends Record<string, unknown> = Record<string, unknown>>(sql: string, params?: readonly unknown[]): Promise<TRecord[]>;
  execute(sql: string, params?: readonly unknown[]): Promise<void>;
}

let databaseClient: Sql | undefined;

export function getDatabaseConfig(): DatabaseConfig {
  const config = getServerConfig();

  if (!config.databaseUrl) {
    throw new Error("DATABASE_URL is required to use the Postgres data layer.");
  }

  return {
    url: config.databaseUrl,
    sslMode: config.databaseSslMode,
    schema: config.databaseSchema,
    maxPoolSize: config.databaseMaxPoolSize,
  };
}

export function requireDatabaseUrl(): string {
  return getDatabaseConfig().url;
}

export function getDatabaseTableNames() {
  return dbSchema;
}

function getSslOption(mode: string) {
  if (mode === "disable") {
    return false;
  }

  return "require";
}

export function getDatabaseClient(): Sql {
  if (!databaseClient) {
    const config = getDatabaseConfig();
    databaseClient = postgres(config.url, {
      max: config.maxPoolSize,
      ssl: getSslOption(config.sslMode),
    });
  }

  return databaseClient;
}

export async function closeDatabaseClient() {
  if (!databaseClient) {
    return;
  }

  await databaseClient.end({ timeout: 5 });
  databaseClient = undefined;
}

export function createDatabaseLayer(executor: SqlExecutor = {
  query: async (sqlText, params = []) => getDatabaseClient().unsafe(sqlText, [...params]) as Promise<Record<string, unknown>[]>,
  execute: async (sqlText, params = []) => {
    await getDatabaseClient().unsafe(sqlText, [...params]);
  },
}) {
  return {
    config: getDatabaseConfig(),
    tables: dbSchema,
    query: executor.query,
    execute: executor.execute,
  };
}