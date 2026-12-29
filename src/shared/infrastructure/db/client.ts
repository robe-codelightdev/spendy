import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

type PostgresClient = ReturnType<typeof postgres>;

type DatabaseGlobals = typeof globalThis & {
  spendyPostgresClient?: PostgresClient;
};

function getDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not defined");
  }

  return databaseUrl;
}

const globalForDb = globalThis as DatabaseGlobals;

const sql =
  globalForDb.spendyPostgresClient ??
  postgres(getDatabaseUrl(), { prepare: false });

if (process.env.NODE_ENV !== "production") {
  globalForDb.spendyPostgresClient = sql;
}

export const db = drizzle(sql, { schema });

export type Database = typeof db;
