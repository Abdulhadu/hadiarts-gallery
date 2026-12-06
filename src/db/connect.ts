import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool as PgPool } from "pg";
import * as schema from "./schema";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export function connectDatabase(url: string): { db: Database; close: () => Promise<void> } {
  if (new URL(url).hostname.endsWith(".neon.tech")) {
    const pool = new NeonPool({ connectionString: url });
    return { db: drizzleNeon({ client: pool, schema }) as unknown as Database, close: () => pool.end() };
  }
  const pool = new PgPool({ connectionString: url, max: 5 });
  return { db: drizzlePg({ client: pool, schema }) as unknown as Database, close: () => pool.end() };
}
