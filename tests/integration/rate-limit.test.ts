import { randomUUID } from "node:crypto";
import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectDatabase, type Database } from "@/db/connect";
import { rateLimits } from "@/db/schema";
import { hitRateLimit } from "@/modules/security/rate-limit";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const prefix = `qa-rl-${randomUUID().slice(0, 8)}`;

describe.skipIf(!url)("rate limit (database)", () => {
  let db: Database;
  let close: () => Promise<void>;

  beforeAll(() => {
    ({ db, close } = connectDatabase(url!));
  });

  afterAll(async () => {
    await db?.delete(rateLimits).where(like(rateLimits.key, `${prefix}%`));
    await close?.();
  });

  const rule = { limit: 3, windowMs: 15 * 60 * 1000 };

  it("allows requests up to the limit, then blocks the rest of the window", async () => {
    const key = `${prefix}-a`;
    const now = new Date("2026-12-12T10:00:00Z");
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await hitRateLimit(db, key, rule, now));
    expect(results).toEqual([true, true, true, false, false]);
  });

  it("starts a fresh count once the window has passed", async () => {
    const key = `${prefix}-b`;
    const start = new Date("2026-12-12T10:00:00Z");
    for (let i = 0; i < 3; i++) await hitRateLimit(db, key, rule, start);
    expect(await hitRateLimit(db, key, rule, new Date(start.getTime() + 60_000))).toBe(false);
    expect(await hitRateLimit(db, key, rule, new Date(start.getTime() + rule.windowMs + 1))).toBe(true);
  });

  it("counts each key on its own", async () => {
    const now = new Date("2026-12-12T10:00:00Z");
    for (let i = 0; i < 3; i++) await hitRateLimit(db, `${prefix}-c`, rule, now);
    expect(await hitRateLimit(db, `${prefix}-d`, rule, now)).toBe(true);
  });

  it("counts correctly when requests arrive at the same moment", async () => {
    const key = `${prefix}-e`;
    const now = new Date("2026-12-12T10:00:00Z");
    const results = await Promise.all(Array.from({ length: 6 }, () => hitRateLimit(db, key, rule, now)));
    expect(results.filter(Boolean)).toHaveLength(3);
  });
});
