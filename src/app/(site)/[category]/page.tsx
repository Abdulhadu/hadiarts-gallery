import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GalleryView } from "@/components/gallery/gallery-view";
import { BeforeAfterSection } from "@/components/gallery/before-after-section";
import { CATEGORIES, loadBeforeAfter, loadGallery, type CategorySlug } from "@/modules/catalog/gallery-page";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((category) => ({ category }));
}

type Props = { params: Promise<{ category: string }>; searchParams: Promise<{ cursor?: string }> };

function isCategory(value: string): value is CategorySlug {
  return value in CATEGORIES;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return {};
  return {
    title: CATEGORIES[category].name,
    description: CATEGORIES[category].intro,
    alternates: { canonical: `/${category}` },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ category }, { cursor }] = await Promise.all([params, searchParams]);
  if (!isCategory(category)) notFound();
  const [data, pairs] = await Promise.all([
    loadGallery(category, cursor),
    category === "portraits" && !cursor ? loadBeforeAfter(category) : Promise.resolve([]),
  ]);
  const { name, intro } = CATEGORIES[category];
  return (
    <GalleryView title={name} intro={intro} active={`/${category}`} data={data} basePath={`/${category}`}>
      <BeforeAfterSection pairs={pairs} />
    </GalleryView>
  );
}
