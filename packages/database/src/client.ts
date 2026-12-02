import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/** Build a Drizzle client from an explicit connection string. */
export function createDb(databaseUrl: string) {
  const sql = neon(databaseUrl);
  return drizzle({ client: sql, schema });
}

export type Database = ReturnType<typeof createDb>;

let cached: Database | undefined;

/**
 * Default client, built lazily from `process.env.DATABASE_URL` on first
 * call (not at import time). Safe for apps like Next.js that guarantee
 * env vars are loaded before request handling.
 *
 * Apps that load env vars themselves at runtime (e.g. NestJS's
 * ConfigModule, which runs *after* module imports resolve) should call
 * `createDb(url)` directly with a value from their own config layer
 * instead — importing this module must never throw.
 */
export function getDb(): Database {
  if (!cached) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL is not set");
    }
    cached = createDb(databaseUrl);
  }
  return cached;
}
