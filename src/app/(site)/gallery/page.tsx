import { AllPaintings, allGalleryMetadata } from "@/components/gallery/gallery-routes";

export const revalidate = 86400;

export const metadata = allGalleryMetadata;

export default function GalleryPage() {
  return <AllPaintings />;
}
