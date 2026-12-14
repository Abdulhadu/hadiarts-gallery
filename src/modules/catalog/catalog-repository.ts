import { and, asc, eq, inArray, isNotNull, ne, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { categories, productMedia, products, productTypes } from "@/db/schema";
import type {
  BeforeAfterPair,
  CardMedia,
  CatalogReader,
  CategoryCount,
  ListPublishedQuery,
  ProductCard,
  ProductDetail,
} from "./catalog-types";

const CLIENT_PHOTO = "reference";
const notClientPhoto = sql`${productMedia.kind}::text <> ${CLIENT_PHOTO}`;

export function createCatalogRepository(db: Database): CatalogReader {
  const mainImage = db
    .select({
      cloudinaryId: productMedia.cloudinaryId,
      width: productMedia.width,
      height: productMedia.height,
      alt: productMedia.alt,
    })
    .from(productMedia)
    .where(and(eq(productMedia.productId, products.id), notClientPhoto))
    .orderBy(asc(productMedia.sortOrder), asc(productMedia.id))
    .limit(1)
    .as("main_image");

  const clientPhoto = db
    .select({
      cloudinaryId: productMedia.cloudinaryId,
      width: productMedia.width,
      height: productMedia.height,
      alt: productMedia.alt,
    })
    .from(productMedia)
    .where(and(eq(productMedia.productId, products.id), sql`${productMedia.kind}::text = ${CLIENT_PHOTO}`))
    .orderBy(asc(productMedia.sortOrder), asc(productMedia.id))
    .limit(1)
    .as("client_photo");

  function cards(where: SQL | undefined, limit: number, first?: SQL): Promise<ProductCard[]> {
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
      .orderBy(...(first ? [first] : []), asc(products.sortOrder), asc(products.id))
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
        ? sql`(${products.sortOrder}, ${products.id}) > (${query.after.sortOrder}::integer, ${query.after.id}::uuid)`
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

    listTopPerCategory(perCategory: number) {
      const ranked = sql`${products.id} in (
        select ranked.id from (
          select p.id, row_number() over (
            partition by p.category_id order by p.is_featured desc, p.sort_order, p.id
          ) as rank
          from ${products} p
          where p.status = 'published'
            and exists (select 1 from ${productMedia} m where m.product_id = p.id and m.kind::text <> ${CLIENT_PHOTO})
        ) ranked where ranked.rank <= ${perCategory}
      )`;
      return cards(
        and(eq(productTypes.key, "painting"), isNotNull(mainImage.cloudinaryId), ranked),
        perCategory * 12,
        sql`${categories.sortOrder}, ${products.isFeatured} desc`,
      );
    },

    listBySlugs(slugs: readonly string[]) {
      if (slugs.length === 0) return Promise.resolve([]);
      return cards(and(inArray(products.slug, [...slugs]), isNotNull(mainImage.cloudinaryId)), slugs.length);
    },

    async countPublishedByCategory(): Promise<CategoryCount[]> {
      return db
        .select({ categorySlug: categories.slug, count: sql<number>`count(*)::int` })
        .from(products)
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .innerJoin(productTypes, eq(productTypes.id, products.productTypeId))
        .where(
          and(
            eq(products.status, "published"),
            eq(categories.isPublished, true),
            eq(productTypes.key, "painting"),
            sql`exists (select 1 from ${productMedia} m where m.product_id = ${products.id} and m.kind::text <> ${CLIENT_PHOTO})`,
          ),
        )
        .groupBy(categories.slug);
    },

    listRelated(productId: string, categorySlug: string, limit: number) {
      return cards(
        and(eq(productTypes.key, "painting"), ne(products.id, productId), isNotNull(mainImage.cloudinaryId)),
        limit,
        sql`case when ${categories.slug} = ${categorySlug} then 0 else 1 end`,
      );
    },

    async listBeforeAfter(categorySlug: string, limit: number): Promise<BeforeAfterPair[]> {
      const rows = await db
        .select({
          slug: products.slug,
          title: products.title,
          beforeId: clientPhoto.cloudinaryId,
          beforeWidth: clientPhoto.width,
          beforeHeight: clientPhoto.height,
          beforeAlt: clientPhoto.alt,
          afterId: mainImage.cloudinaryId,
          afterWidth: mainImage.width,
          afterHeight: mainImage.height,
          afterAlt: mainImage.alt,
        })
        .from(products)
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .innerJoin(productTypes, eq(productTypes.id, products.productTypeId))
        .innerJoinLateral(clientPhoto, sql`true`)
        .innerJoinLateral(mainImage, sql`true`)
        .where(
          and(
            eq(products.status, "published"),
            eq(categories.isPublished, true),
            eq(productTypes.isEnabled, true),
            eq(categories.slug, categorySlug),
          ),
        )
        .orderBy(asc(products.sortOrder), asc(products.id))
        .limit(limit);
      return rows.flatMap((r) => {
        const before = toMedia(r.beforeId, r.beforeWidth, r.beforeHeight, r.beforeAlt);
        const after = toMedia(r.afterId, r.afterWidth, r.afterHeight, r.afterAlt);
        return before && after ? [{ slug: r.slug, title: r.title, before, after }] : [];
      });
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
