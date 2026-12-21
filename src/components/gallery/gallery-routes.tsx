import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BeforeAfterSection } from "@/components/gallery/before-after-section";
import { GalleryView } from "@/components/gallery/gallery-view";
import { isCursor } from "@/lib/cursor";
import { CATEGORIES, loadBeforeAfter, loadGallery, type CategorySlug } from "@/modules/catalog/gallery-page";

const ALL_TITLE = "Gallery";
const ALL_INTRO =
  "Every painting here is an original in oil. Open one to see it larger, read its story and ask about it.";

export const allGalleryMetadata: Metadata = {
  alternates: { canonical: "/gallery" },
  title: ALL_TITLE,
  description: "Original oil paintings by HadiArts Gallery: portraits, abstract canvases and nature scenes.",
};

export function isCategory(value: string): value is CategorySlug {
  return value in CATEGORIES;
}

export function categoryMetadata(category: string): Metadata {
  if (!isCategory(category)) return {};
  return {
    title: CATEGORIES[category].name,
    description: CATEGORIES[category].intro,
    alternates: { canonical: `/${category}` },
  };
}

function checkedCursor(cursor?: string): string | undefined {
  if (cursor === undefined) return undefined;
  if (!isCursor(cursor)) notFound();
  return cursor;
}

export async function AllPaintings({ cursor }: { cursor?: string }) {
  const data = await loadGallery(undefined, checkedCursor(cursor));
  return <GalleryView title={ALL_TITLE} intro={ALL_INTRO} data={data} basePath="/gallery" />;
}

export async function CategoryPaintings({ category, cursor }: { category: string; cursor?: string }) {
  if (!isCategory(category)) notFound();
  const pageCursor = checkedCursor(cursor);
  const [data, pairs] = await Promise.all([
    loadGallery(category, pageCursor),
    category === "portraits" && !pageCursor ? loadBeforeAfter(category) : Promise.resolve([]),
  ]);
  const { name, intro } = CATEGORIES[category];
  return (
    <GalleryView title={name} intro={intro} active={`/${category}`} data={data} basePath={`/${category}`}>
      <BeforeAfterSection pairs={pairs} />
    </GalleryView>
  );
}
