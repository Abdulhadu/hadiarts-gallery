import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool as PgPool } from "pg";
import { logger } from "@/lib/logger";
import * as schema from "./schema";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

type Pool = { on(event: "error", listener: (error: Error) => void): unknown; end(): Promise<void> } & {
  emit(event: string, ...args: unknown[]): boolean;
};

export type Connection = { db: Database; pool: Pool; close: () => Promise<void> };

const POOL_OPTIONS = { max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 };

function watch<P extends Pool>(pool: P): P {
  pool.on("error", (error) => {
    logger.error({ err: { name: error.name, message: error.message } }, "database pool error");
  });
  return pool;
}

export function connectDatabase(url: string): Connection {
  if (new URL(url).hostname.endsWith(".neon.tech")) {
    const pool = watch(new NeonPool({ connectionString: url, ...POOL_OPTIONS }));
    const db = drizzleNeon({ client: pool, schema }) as unknown as Database;
    return { db, pool, close: () => pool.end() };
  }
  const pool = watch(new PgPool({ connectionString: url, ...POOL_OPTIONS }));
  const db = drizzlePg({ client: pool, schema }) as unknown as Database;
  return { db, pool, close: () => pool.end() };
}
