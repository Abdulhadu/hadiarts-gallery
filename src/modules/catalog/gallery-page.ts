import "server-only";
import { env } from "@/lib/env";
import { catalogService, hasDatabase } from "@/modules/services";
import { galleryCards, type GalleryCard } from "./display";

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
