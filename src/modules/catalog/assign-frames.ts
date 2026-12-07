import { eq, sql } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { categories, products } from "@/db/schema";
import type { FrameStyle } from "./display";

const BY_CATEGORY: Record<string, FrameStyle> = { portraits: "gold", abstract: "black" };

export function frameForCategory(slug: string | null): FrameStyle {
  return (slug && BY_CATEGORY[slug]) || "walnut";
}

export type FrameChange = { slug: string; frame: FrameStyle };

export async function assignFrames(db: Database, { apply }: { apply: boolean }): Promise<FrameChange[]> {
  const rows = await db
    .select({ id: products.id, slug: products.slug, category: categories.slug })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(sql`coalesce(${products.attributes}->>'frame', 'none') = 'none'`);
  const changes = rows.map((r) => ({ id: r.id, slug: r.slug, frame: frameForCategory(r.category) }));
  if (apply)
    for (const c of changes)
      await db
        .update(products)
        .set({ attributes: sql`${products.attributes} || jsonb_build_object('frame', ${c.frame}::text)` })
        .where(eq(products.id, c.id));
  return changes.map(({ slug, frame }) => ({ slug, frame }));
}
