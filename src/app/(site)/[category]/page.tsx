import type { Metadata } from "next";
import { CategoryPaintings, categoryMetadata } from "@/components/gallery/gallery-routes";
import { CATEGORIES } from "@/modules/catalog/gallery-page";

export const revalidate = 86400;

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((category) => ({ category }));
}

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return categoryMetadata((await params).category);
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  return <CategoryPaintings category={category} />;
}
