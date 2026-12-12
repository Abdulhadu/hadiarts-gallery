import { headers } from "next/headers";
import { db } from "@/db/client";
import { TURNSTILE_TEST_SECRETS } from "@/lib/turnstile";
import { hitRateLimit, type RateRule } from "./rate-limit";

const MINUTE = 60 * 1000;

export const GUARD_RULES = {
  signin: { limit: 5, windowMs: 15 * MINUTE },
  signinIp: { limit: 10, windowMs: 15 * MINUTE },
  contact: { limit: 5, windowMs: 60 * MINUTE },
  photo: { limit: 10, windowMs: 60 * MINUTE },
  order: { limit: 5, windowMs: 60 * MINUTE },
} satisfies Record<string, RateRule>;

export type GuardScope = keyof typeof GUARD_RULES;

export function clientIp(h: Headers): string {
  const direct = h.get("x-nf-client-connection-ip")?.trim();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (direct || forwarded || "unknown").slice(0, 64);
}

export async function requestIp(): Promise<string> {
  return clientIp(await headers());
}

export async function allowRequest(scope: GuardScope, id: string): Promise<boolean> {
  if (process.env.TURNSTILE_SECRET_KEY === TURNSTILE_TEST_SECRETS.pass) return true;
  try {
    return await hitRateLimit(db(), `${scope}:${id.toLowerCase().slice(0, 150)}`, GUARD_RULES[scope]);
  } catch {
    return true;
  }
}
