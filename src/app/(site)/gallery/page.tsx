import type { Metadata } from "next";
import { GalleryView } from "@/components/gallery/gallery-view";
import { loadGallery } from "@/modules/catalog/gallery-page";

export const metadata: Metadata = {
  alternates: { canonical: "/gallery" },
  title: "Gallery",
  description: "Original oil paintings by HadiArts Gallery: portraits, abstract canvases and nature scenes.",
};

type Props = { searchParams: Promise<{ cursor?: string }> };

export default async function GalleryPage({ searchParams }: Props) {
  const { cursor } = await searchParams;
  const data = await loadGallery(undefined, cursor);
  return (
    <GalleryView
      title="Gallery"
      intro="Every painting here is an original in oil. Open one to see it larger, read its story and ask about it."
      data={data}
      basePath="/gallery"
    />
  );
}
