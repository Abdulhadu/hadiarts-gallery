import "server-only";
import { requireEnv } from "@/lib/env";
import { connectDatabase, type Database } from "./connect";

let instance: Database | undefined;

export function db(): Database {
  instance ??= connectDatabase(requireEnv("DATABASE_URL")).db;
  return instance;
}

export type { Database };
