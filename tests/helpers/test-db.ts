import { randomUUID } from "node:crypto";
import { and, eq, inArray, like, or } from "drizzle-orm";
import { connectDatabase, type Database } from "@/db/connect";
import { categories, MEDIA_KINDS, productMedia, products, productTypes } from "@/db/schema";
import { createCatalogRepository } from "@/modules/catalog/catalog-repository";

type ProductSeed = {
  slug: string;
  title: string;
  categoryId: string;
  sortOrder: number;
  status: "draft" | "published";
  isFeatured?: boolean;
};

type MediaSeed = {
  cloudinaryId: string;
  sortOrder: number;
  kind: (typeof MEDIA_KINDS)[number];
  width?: number;
  height?: number;
};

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

    async insertProductRow(seed: {
      slug: string;
      title: string;
      category: string;
      status: "draft" | "published";
      isFeatured?: boolean;
    }): Promise<void> {
      const categoryId = await this.categoryId("painting", seed.category);
      await db.insert(products).values({
        slug: seed.slug,
        title: seed.title,
        status: seed.status,
        isFeatured: seed.isFeatured ?? false,
        publishedAt: seed.status === "published" ? new Date() : null,
        categoryId,
        productTypeId: await typeId("painting"),
        sortOrder: TEST_SORT_BASE,
        attributes: { medium: "Oil on canvas", widthCm: 40, heightCm: 50, year: 2025, frame: "none" },
      });
    },

    async deleteProductsWhereSlugStarts(prefix: string): Promise<void> {
      await db.delete(products).where(like(products.slug, `${prefix}%`));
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
        .values(seeds.map((s) => ({ width: 800, height: 1000, ...s, productId: product.id, alt: `${slug} image` })));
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
