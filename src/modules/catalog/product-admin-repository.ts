import { and, eq, ne } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { categories, products, productTypes } from "@/db/schema";
import { AppError } from "@/lib/errors";
import type { NewProductRow, ProductWriter } from "./product-admin-types";

export function createProductAdminRepository(db: Database): ProductWriter {
  async function resolveTypeId(row: NewProductRow): Promise<string> {
    const [match] = await db
      .select({ typeId: productTypes.id })
      .from(categories)
      .innerJoin(productTypes, eq(productTypes.id, categories.productTypeId))
      .where(and(eq(categories.id, row.categoryId), eq(productTypes.key, row.typeKey)))
      .limit(1);
    if (!match) throw new AppError("VALIDATION", "The category does not belong to this product type");
    return match.typeId;
  }

  function columns(row: NewProductRow, productTypeId: string) {
    const { typeKey: _typeKey, ...rest } = row;
    return { ...rest, productTypeId };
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
      const [created] = await db.insert(products).values(columns(row, typeId)).returning({ id: products.id });
      if (!created) throw new AppError("INTERNAL", "Insert returned no row");
      return created;
    },

    async update(id: string, row: NewProductRow): Promise<boolean> {
      const typeId = await resolveTypeId(row);
      const updated = await db
        .update(products)
        .set(columns(row, typeId))
        .where(eq(products.id, id))
        .returning({ id: products.id });
      return updated.length > 0;
    },
  };
}
