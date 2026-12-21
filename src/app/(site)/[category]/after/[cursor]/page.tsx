import type { Metadata } from "next";
import { CategoryPaintings, categoryMetadata } from "@/components/gallery/gallery-routes";

export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ category: string; cursor: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return categoryMetadata((await params).category);
}

export default async function CategoryNextPage({ params }: Props) {
  const { category, cursor } = await params;
  return <CategoryPaintings category={category} cursor={cursor} />;
}
