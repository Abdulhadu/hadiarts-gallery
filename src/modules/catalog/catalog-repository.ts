import { and, asc, eq, gt, isNotNull, or, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { categories, productMedia, products, productTypes } from "@/db/schema";
import type { CardMedia, CatalogReader, ListPublishedQuery, ProductCard, ProductDetail } from "./catalog-types";

export function createCatalogRepository(db: Database): CatalogReader {
  const mainImage = db
    .select({
      cloudinaryId: productMedia.cloudinaryId,
      width: productMedia.width,
      height: productMedia.height,
      alt: productMedia.alt,
    })
    .from(productMedia)
    .where(eq(productMedia.productId, products.id))
    .orderBy(asc(productMedia.sortOrder), asc(productMedia.id))
    .limit(1)
    .as("main_image");

  function cards(where: SQL | undefined, limit: number): Promise<ProductCard[]> {
    return db
      .select({
        id: products.id,
        slug: products.slug,
        title: products.title,
        categorySlug: categories.slug,
        availability: products.availability,
        priceCents: products.priceCents,
        currency: products.currency,
        attributes: products.attributes,
        sortOrder: products.sortOrder,
        mediaId: mainImage.cloudinaryId,
        mediaWidth: mainImage.width,
        mediaHeight: mainImage.height,
        mediaAlt: mainImage.alt,
      })
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .innerJoin(productTypes, eq(productTypes.id, products.productTypeId))
      .leftJoinLateral(mainImage, sql`true`)
      .where(
        and(
          eq(products.status, "published"),
          eq(categories.isPublished, true),
          eq(productTypes.isEnabled, true),
          where,
        ),
      )
      .orderBy(asc(products.sortOrder), asc(products.id))
      .limit(limit)
      .then((rows) =>
        rows.map(({ mediaId, mediaWidth, mediaHeight, mediaAlt, ...row }) => ({
          ...row,
          media: toMedia(mediaId, mediaWidth, mediaHeight, mediaAlt),
        })),
      );
  }

  return {
    listPublished(query: ListPublishedQuery) {
      const after = query.after
        ? or(
            gt(products.sortOrder, query.after.sortOrder),
            and(eq(products.sortOrder, query.after.sortOrder), gt(products.id, query.after.id)),
          )
        : undefined;
      return cards(
        and(
          eq(productTypes.key, query.typeKey),
          query.categorySlug ? eq(categories.slug, query.categorySlug) : undefined,
          after,
        ),
        query.limit,
      );
    },

    listFeatured(limit: number) {
      return cards(and(eq(products.isFeatured, true), isNotNull(mainImage.cloudinaryId)), limit);
    },

    async findPublishedBySlug(slug: string): Promise<ProductDetail | null> {
      const product = await db.query.products.findFirst({
        where: and(eq(products.slug, slug), eq(products.status, "published")),
        with: {
          category: { columns: { slug: true, name: true, isPublished: true } },
          productType: { columns: { isEnabled: true } },
          media: {
            columns: { cloudinaryId: true, width: true, height: true, alt: true, kind: true },
            orderBy: [asc(productMedia.sortOrder), asc(productMedia.id)],
          },
        },
      });
      if (!product || !product.category.isPublished || !product.productType.isEnabled) return null;
      return {
        id: product.id,
        slug: product.slug,
        title: product.title,
        summary: product.summary,
        story: product.story,
        categorySlug: product.category.slug,
        categoryName: product.category.name,
        availability: product.availability,
        priceCents: product.priceCents,
        currency: product.currency,
        attributes: product.attributes,
        media: product.media,
      };
    },
  };
}

function toMedia(
  cloudinaryId: string | null,
  width: number | null,
  height: number | null,
  alt: string | null,
): CardMedia | null {
  if (cloudinaryId === null || width === null || height === null || alt === null) return null;
  return { cloudinaryId, width, height, alt };
}
