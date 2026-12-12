import { and, asc, eq } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { products, productTypes } from "@/db/schema/catalog";

const MAX_URLS = 5000;

export async function listSitemapPaintings(db: Database): Promise<{ slug: string; updatedAt: Date }[]> {
  return db
    .select({ slug: products.slug, updatedAt: products.updatedAt })
    .from(products)
    .innerJoin(productTypes, eq(productTypes.id, products.productTypeId))
    .where(and(eq(productTypes.key, "painting"), eq(products.status, "published")))
    .orderBy(asc(products.sortOrder), asc(products.id))
    .limit(MAX_URLS);
}
