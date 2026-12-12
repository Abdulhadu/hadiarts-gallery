import { sql } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { rateLimits } from "@/db/schema/security";

export type RateRule = { limit: number; windowMs: number };

export async function hitRateLimit(
  db: Database,
  key: string,
  rule: RateRule,
  now: Date = new Date(),
): Promise<boolean> {
  const expired = new Date(now.getTime() - rule.windowMs);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, windowStart: now, count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        windowStart: sql`case when ${rateLimits.windowStart} <= ${expired.toISOString()}::timestamptz then ${now.toISOString()}::timestamptz else ${rateLimits.windowStart} end`,
        count: sql`case when ${rateLimits.windowStart} <= ${expired.toISOString()}::timestamptz then 1 else ${rateLimits.count} + 1 end`,
      },
    })
    .returning({ count: rateLimits.count });
  return (row?.count ?? Infinity) <= rule.limit;
}
