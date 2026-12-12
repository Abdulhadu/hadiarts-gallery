import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { categories, productMedia, products, productTypes } from "@/db/schema/catalog";
import { galleryLayouts, type GalleryLayout } from "@/db/schema/content";
import type { LayoutPainting, LayoutRoom } from "./layout-editor";

export async function latestPublishedLayout(db: Database): Promise<GalleryLayout | null> {
  const [row] = await db
    .select({ layout: galleryLayouts.layout })
    .from(galleryLayouts)
    .where(isNotNull(galleryLayouts.publishedAt))
    .orderBy(desc(galleryLayouts.version))
    .limit(1);
  return row?.layout ?? null;
}

const PAINTING = "painting";

export async function listLayoutRooms(db: Database): Promise<LayoutRoom[]> {
  return db
    .select({ id: categories.id, slug: categories.slug, title: categories.name })
    .from(categories)
    .innerJoin(productTypes, eq(productTypes.id, categories.productTypeId))
    .where(eq(productTypes.key, PAINTING))
    .orderBy(asc(categories.sortOrder), asc(categories.slug));
}

export async function listLayoutPaintings(db: Database): Promise<LayoutPainting[]> {
  return db
    .select({
      id: products.id,
      title: products.title,
      categoryId: categories.id,
      categorySlug: categories.slug,
      isFeatured: products.isFeatured,
      thumbId: sql<string | null>`(
        select m.cloudinary_id from ${productMedia} m
        where m.product_id = ${products.id}
        order by (m.kind = 'main') desc, m.sort_order asc
        limit 1
      )`,
    })
    .from(products)
    .innerJoin(productTypes, eq(productTypes.id, products.productTypeId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(productTypes.key, PAINTING), eq(products.status, "published")))
    .orderBy(asc(products.sortOrder), asc(products.id));
}

export async function publishLayout(db: Database, layout: GalleryLayout): Promise<void> {
  await db.insert(galleryLayouts).values({
    version: sql`(select coalesce(max(${galleryLayouts.version}), 0) + 1 from ${galleryLayouts})`,
    layout,
    publishedAt: new Date(),
  });
}
