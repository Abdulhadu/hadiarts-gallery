import { desc, isNotNull } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { galleryLayouts, type GalleryLayout } from "@/db/schema/content";

export async function latestPublishedLayout(db: Database): Promise<GalleryLayout | null> {
  const [row] = await db
    .select({ layout: galleryLayouts.layout })
    .from(galleryLayouts)
    .where(isNotNull(galleryLayouts.publishedAt))
    .orderBy(desc(galleryLayouts.version))
    .limit(1);
  return row?.layout ?? null;
}
