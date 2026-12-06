import "server-only";
import { AppError } from "@/lib/errors";
import { parseServerEnv, type ServerEnv } from "@/lib/env-schema";

export const env: ServerEnv = parseServerEnv(process.env);

export function requireEnv<K extends keyof ServerEnv>(key: K): NonNullable<ServerEnv[K]> {
  const value = env[key];
  if (value === undefined || value === null || value === "") {
    throw new AppError("INTERNAL", `Service not configured: ${String(key)}`);
  }
  return value as NonNullable<ServerEnv[K]>;
}
