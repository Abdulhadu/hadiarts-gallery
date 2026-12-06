import { randomUUID } from "node:crypto";
import { and, eq, inArray, like, or } from "drizzle-orm";
import { connectDatabase, type Database } from "@/db/connect";
import { categories, productMedia, products, productTypes } from "@/db/schema";
import { createCatalogRepository } from "@/modules/catalog/catalog-repository";

type ProductSeed = {
  slug: string;
  title: string;
  categoryId: string;
  sortOrder: number;
  status: "draft" | "published";
  isFeatured?: boolean;
};

type MediaSeed = { cloudinaryId: string; sortOrder: number; kind: "main" | "detail" };

const TEST_SORT_BASE = -2_000_000_000;

export async function createTestDb(url: string) {
  const { db, close } = connectDatabase(url);
  const runId = randomUUID().slice(0, 8);
  const prefix = `t_${runId}_`;
  const qaPrefix = `t-qa-${runId}-`;

  const typeIds = new Map<string, string>();
  async function typeId(key: string): Promise<string> {
    const cached = typeIds.get(key);
    if (cached) return cached;
    const [row] = await db.select({ id: productTypes.id }).from(productTypes).where(eq(productTypes.key, key));
    if (!row) throw new Error(`Missing product type ${key}`);
    typeIds.set(key, row.id);
    return row.id;
  }

  return {
    db,
    repo: createCatalogRepository(db),
    qaPrefix,
    slug: (name: string) => `${prefix}${name}`,

    async categoryId(typeKey: string, slug: string): Promise<string> {
      const [row] = await db
        .select({ id: categories.id })
        .from(categories)
        .where(and(eq(categories.productTypeId, await typeId(typeKey)), eq(categories.slug, slug)));
      if (!row) throw new Error(`Missing category ${slug}`);
      return row.id;
    },

    async insertProducts(seeds: ProductSeed[]): Promise<void> {
      const painting = await typeId("painting");
      await db.insert(products).values(
        seeds.map((s) => ({
          ...s,
          sortOrder: TEST_SORT_BASE + s.sortOrder,
          productTypeId: painting,
          isFeatured: s.isFeatured ?? false,
          publishedAt: s.status === "published" ? new Date() : null,
          attributes: { medium: "Oil on canvas", widthCm: 40, heightCm: 50, year: 2025, frame: "none" },
        })),
      );
    },

    async productId(slug: string): Promise<string> {
      const [row] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug));
      if (!row) throw new Error(`Missing product ${slug}`);
      return row.id;
    },

    async insertMedia(slug: string, seeds: MediaSeed[]): Promise<void> {
      const [product] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug));
      if (!product) throw new Error(`Missing product ${slug}`);
      await db
        .insert(productMedia)
        .values(seeds.map((s) => ({ ...s, productId: product.id, width: 800, height: 1000, alt: `${slug} image` })));
    },

    async cleanup(): Promise<void> {
      const rows = await db
        .select({ id: products.id })
        .from(products)
        .where(or(like(products.slug, `${prefix.replaceAll("_", "\\_")}%`), like(products.slug, `${qaPrefix}%`)));
      if (rows.length)
        await db.delete(products).where(
          inArray(
            products.id,
            rows.map((r) => r.id),
          ),
        );
      await close();
    },
  };
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>;
export type { Database };
