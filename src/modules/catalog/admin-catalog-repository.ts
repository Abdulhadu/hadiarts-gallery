import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { categories, productMedia, products, productTypes } from "@/db/schema";
import { createMediaRepository } from "@/modules/media/media-repository";
import type { PaintingImage } from "@/modules/media/media-types";
import type { Availability } from "./catalog-types";
import type { ProductStatus } from "./product-admin-types";

export type AdminPaintingRow = {
  id: string;
  slug: string;
  title: string;
  status: ProductStatus;
  availability: Availability;
  priceCents: number | null;
  currency: string;
  isFeatured: boolean;
  categoryName: string;
  photoCount: number;
  mainImage: { cloudinaryId: string; width: number; height: number } | null;
};

export type AdminPaintingDetail = {
  id: string;
  typeKey: string;
  categoryId: string;
  slug: string;
  title: string;
  summary: string | null;
  story: string | null;
  status: ProductStatus;
  availability: Availability;
  priceCents: number | null;
  currency: string;
  attributes: Record<string, unknown>;
  isFeatured: boolean;
  sortOrder: number;
  images: PaintingImage[];
};

export type CategoryOption = { id: string; name: string; slug: string };

export function createAdminCatalogRepository(db: Database) {
  const media = createMediaRepository(db);

  const mainImage = db
    .select({ cloudinaryId: productMedia.cloudinaryId, width: productMedia.width, height: productMedia.height })
    .from(productMedia)
    .where(eq(productMedia.productId, products.id))
    .orderBy(asc(productMedia.sortOrder), asc(productMedia.id))
    .limit(1)
    .as("main_image");

  return {
    async listForAdmin(): Promise<AdminPaintingRow[]> {
      const rows = await db
        .select({
          id: products.id,
          slug: products.slug,
          title: products.title,
          status: products.status,
          availability: products.availability,
          priceCents: products.priceCents,
          currency: products.currency,
          isFeatured: products.isFeatured,
          categoryName: categories.name,
          photoCount: sql<number>`(select count(*)::int from ${productMedia} where ${productMedia.productId} = ${products.id})`,
          imageId: mainImage.cloudinaryId,
          imageWidth: mainImage.width,
          imageHeight: mainImage.height,
        })
        .from(products)
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .leftJoinLateral(mainImage, sql`true`)
        .orderBy(asc(products.sortOrder), desc(products.createdAt));
      return rows.map(({ imageId, imageWidth, imageHeight, ...row }) => ({
        ...row,
        mainImage:
          imageId !== null && imageWidth !== null && imageHeight !== null
            ? { cloudinaryId: imageId, width: imageWidth, height: imageHeight }
            : null,
      }));
    },

    async getForEdit(id: string): Promise<AdminPaintingDetail | null> {
      const [row] = await db
        .select({
          id: products.id,
          typeKey: productTypes.key,
          categoryId: products.categoryId,
          slug: products.slug,
          title: products.title,
          summary: products.summary,
          story: products.story,
          status: products.status,
          availability: products.availability,
          priceCents: products.priceCents,
          currency: products.currency,
          attributes: products.attributes,
          isFeatured: products.isFeatured,
          sortOrder: products.sortOrder,
        })
        .from(products)
        .innerJoin(productTypes, eq(productTypes.id, products.productTypeId))
        .where(eq(products.id, id))
        .limit(1);
      if (!row) return null;
      return { ...row, images: await media.list(id) };
    },

    listCategories(typeKey: string): Promise<CategoryOption[]> {
      return db
        .select({ id: categories.id, name: categories.name, slug: categories.slug })
        .from(categories)
        .innerJoin(productTypes, eq(productTypes.id, categories.productTypeId))
        .where(and(eq(productTypes.key, typeKey)))
        .orderBy(asc(categories.sortOrder), asc(categories.name));
    },
  };
}
