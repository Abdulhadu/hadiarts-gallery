import "server-only";
import { env } from "@/lib/env";
import { catalogService, hasDatabase } from "@/modules/services";
import { galleryCards, responsiveImage, type GalleryCard, type ResponsiveImage } from "./display";

export const CATEGORIES = {
  portraits: {
    name: "Portraits",
    intro: "Memorial, pet, family and couple portraits, painted in oil from photographs.",
  },
  abstract: { name: "Abstract", intro: "Color, pattern and surreal figures on large canvases." },
  nature: { name: "Nature", intro: "Landscapes, village scenes and animals in their surroundings." },
} as const;

export type CategorySlug = keyof typeof CATEGORIES;

export type GalleryData = { cards: GalleryCard[]; nextCursor: string | null };

export async function loadGallery(category?: CategorySlug, cursor?: string): Promise<GalleryData> {
  if (!hasDatabase() || !env.CLOUDINARY_CLOUD_NAME) return { cards: [], nextCursor: null };
  const service = catalogService();
  let result = await service.listGallery({ category, cursor });
  if (!result.ok && result.error.code === "VALIDATION" && cursor) result = await service.listGallery({ category });
  if (!result.ok) return { cards: [], nextCursor: null };
  return { cards: galleryCards(result.data.items, env.CLOUDINARY_CLOUD_NAME), nextCursor: result.data.nextCursor };
}

export type BeforeAfterCard = { slug: string; title: string; before: ResponsiveImage; after: ResponsiveImage };

export async function loadBeforeAfter(category: CategorySlug): Promise<BeforeAfterCard[]> {
  const cloud = env.CLOUDINARY_CLOUD_NAME;
  if (!hasDatabase() || !cloud) return [];
  const result = await catalogService().getBeforeAfter(category);
  if (!result.ok) return [];
  return result.data.map((pair) => ({
    slug: pair.slug,
    title: pair.title,
    before: responsiveImage(cloud, pair.before, 1200),
    after: responsiveImage(cloud, pair.after, 1200),
  }));
}
