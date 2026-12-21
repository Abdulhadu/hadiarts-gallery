import { AllPaintings, allGalleryMetadata } from "@/components/gallery/gallery-routes";

export const revalidate = 86400;

export const metadata = allGalleryMetadata;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ cursor: string }> };

export default async function GalleryNextPage({ params }: Props) {
  const { cursor } = await params;
  return <AllPaintings cursor={cursor} />;
}
