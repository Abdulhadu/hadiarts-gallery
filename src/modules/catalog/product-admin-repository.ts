import { and, eq, ne, sql } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { categories, products, productTypes } from "@/db/schema";
import { AppError } from "@/lib/errors";
import type { NewProductRow, ProductUpdateRow, ProductWriter } from "./product-admin-types";

export function createProductAdminRepository(db: Database): ProductWriter {
  async function resolveTypeId(row: Pick<NewProductRow, "categoryId" | "typeKey">): Promise<string> {
    const [match] = await db
      .select({ typeId: productTypes.id })
      .from(categories)
      .innerJoin(productTypes, eq(productTypes.id, categories.productTypeId))
      .where(and(eq(categories.id, row.categoryId), eq(productTypes.key, row.typeKey)))
      .limit(1);
    if (!match) throw new AppError("VALIDATION", "The category does not belong to this product type");
    return match.typeId;
  }

  function editable(row: ProductUpdateRow | NewProductRow, productTypeId: string) {
    return {
      productTypeId,
      categoryId: row.categoryId,
      title: row.title,
      summary: row.summary,
      story: row.story,
      status: row.status,
      availability: row.availability,
      priceCents: row.priceCents,
      currency: row.currency,
      attributes: row.attributes,
      isFeatured: row.isFeatured,
      sortOrder: row.sortOrder,
    };
  }

  return {
    async slugExists(slug: string, exceptId?: string): Promise<boolean> {
      const [hit] = await db
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.slug, slug), exceptId ? ne(products.id, exceptId) : undefined))
        .limit(1);
      return Boolean(hit);
    },

    async insert(row: NewProductRow): Promise<{ id: string }> {
      const typeId = await resolveTypeId(row);
      const [created] = await db
        .insert(products)
        .values({ ...editable(row, typeId), slug: row.slug, publishedAt: row.publishedAt })
        .returning({ id: products.id });
      if (!created) throw new AppError("INTERNAL", "Insert returned no row");
      return created;
    },

    async update(id: string, row: ProductUpdateRow): Promise<{ slug: string } | null> {
      const typeId = await resolveTypeId(row);
      const [updated] = await db
        .update(products)
        .set({
          ...editable(row, typeId),
          ...(row.slug ? { slug: row.slug } : {}),
          publishedAt: row.publishAt ? sql`coalesce(${products.publishedAt}, ${row.publishAt})` : null,
        })
        .where(eq(products.id, id))
        .returning({ slug: products.slug });
      return updated ?? null;
    },
  };
}
