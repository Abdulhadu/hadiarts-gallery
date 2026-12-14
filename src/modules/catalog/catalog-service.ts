import { z } from "@/lib/zod";
import { decodeCursor, encodeCursor } from "@/lib/cursor";
import { AppError, withErrorHandling, type Result } from "@/lib/errors";
import type { BeforeAfterPair, CatalogReader, CategoryCount, ProductCard, ProductDetail } from "./catalog-types";
import { interleaveByCategory } from "./home-mix";

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 60;
const FEATURED_LIMIT = 6;
const HOME_MIX_PER_CATEGORY = 6;
const RELATED_LIMIT = 4;
const PAIR_LIMIT = 3;
const PAINTING = "painting";

const slugParam = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(120);

const galleryInput = z.object({
  category: slugParam.optional(),
  cursor: z.string().max(200).optional(),
  limit: z.number().int().positive().optional(),
});

const relatedInput = z.object({ productId: z.uuid(), categorySlug: slugParam });

export type GalleryPage = { items: ProductCard[]; nextCursor: string | null };

export function createCatalogService(repo: CatalogReader) {
  return {
    listGallery(input: { category?: string; cursor?: string; limit?: number }): Promise<Result<GalleryPage>> {
      return withErrorHandling("catalog.listGallery", async () => {
        const parsed = galleryInput.safeParse(input);
        if (!parsed.success) throw new AppError("VALIDATION", "Invalid gallery filters", parsed.error.issues);
        const limit = Math.min(parsed.data.limit ?? DEFAULT_LIMIT, MAX_LIMIT);
        const rows = await repo.listPublished({
          typeKey: PAINTING,
          categorySlug: parsed.data.category,
          after: parsed.data.cursor ? decodeCursor(parsed.data.cursor) : undefined,
          limit: limit + 1,
        });
        const items = rows.slice(0, limit);
        const last = items.at(-1);
        const nextCursor =
          rows.length > limit && last ? encodeCursor({ sortOrder: last.sortOrder, id: last.id }) : null;
        return { items, nextCursor };
      });
    },

    getProduct(slug: string): Promise<Result<ProductDetail>> {
      return withErrorHandling("catalog.getProduct", async () => {
        const parsed = slugParam.safeParse(slug);
        const product = parsed.success ? await repo.findPublishedBySlug(parsed.data) : null;
        if (!product) throw new AppError("NOT_FOUND", "Painting not found");
        return product;
      });
    },

    getRelated(productId: string, categorySlug: string): Promise<Result<ProductCard[]>> {
      return withErrorHandling("catalog.getRelated", async () => {
        const parsed = relatedInput.safeParse({ productId, categorySlug });
        if (!parsed.success) throw new AppError("VALIDATION", "Invalid painting", parsed.error.issues);
        return repo.listRelated(parsed.data.productId, parsed.data.categorySlug, RELATED_LIMIT);
      });
    },

    getBeforeAfter(categorySlug: string): Promise<Result<BeforeAfterPair[]>> {
      return withErrorHandling("catalog.getBeforeAfter", async () => {
        const parsed = slugParam.safeParse(categorySlug);
        if (!parsed.success) throw new AppError("VALIDATION", "Invalid category");
        return repo.listBeforeAfter(parsed.data, PAIR_LIMIT);
      });
    },

    getFeatured(): Promise<Result<ProductCard[]>> {
      return withErrorHandling("catalog.getFeatured", () => repo.listFeatured(FEATURED_LIMIT));
    },

    getHomeMix(): Promise<Result<ProductCard[]>> {
      return withErrorHandling("catalog.getHomeMix", async () =>
        interleaveByCategory(await repo.listTopPerCategory(HOME_MIX_PER_CATEGORY)),
      );
    },

    getCategoryCounts(): Promise<Result<CategoryCount[]>> {
      return withErrorHandling("catalog.getCategoryCounts", () => repo.countPublishedByCategory());
    },

    getBySlugs(slugs: readonly string[]): Promise<Result<ProductCard[]>> {
      return withErrorHandling("catalog.getBySlugs", async () => {
        const parsed = slugParam.array().max(40).safeParse(slugs);
        if (!parsed.success) throw new AppError("VALIDATION", "Invalid painting list");
        const rows = await repo.listBySlugs(parsed.data);
        const bySlug = new Map(rows.map((row) => [row.slug, row]));
        return parsed.data.flatMap((slug) => bySlug.get(slug) ?? []);
      });
    },
  };
}
