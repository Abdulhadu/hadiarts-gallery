import type { Cursor } from "@/lib/cursor";

export type Availability = "available" | "sold" | "commission_sample" | "made_to_order";

export type CardMedia = { cloudinaryId: string; width: number; height: number; alt: string };

export type ProductCard = {
  id: string;
  slug: string;
  title: string;
  categorySlug: string;
  availability: Availability;
  priceCents: number | null;
  currency: string;
  attributes: Record<string, unknown>;
  media: CardMedia | null;
  sortOrder: number;
};

export type ProductDetail = Omit<ProductCard, "media" | "sortOrder"> & {
  summary: string | null;
  story: string | null;
  categoryName: string;
  media: (CardMedia & { kind: "main" | "detail" | "wall" | "process" | "reference" })[];
};

export type ListPublishedQuery = {
  typeKey: string;
  categorySlug?: string;
  after?: Cursor;
  limit: number;
};

export type CategoryCount = { categorySlug: string; count: number };

export type BeforeAfterPair = { slug: string; title: string; before: CardMedia; after: CardMedia };

export interface CatalogReader {
  listPublished(query: ListPublishedQuery): Promise<ProductCard[]>;
  findPublishedBySlug(slug: string): Promise<ProductDetail | null>;
  listFeatured(limit: number): Promise<ProductCard[]>;
  listTopPerCategory(perCategory: number): Promise<ProductCard[]>;
  listBySlugs(slugs: readonly string[]): Promise<ProductCard[]>;
  countPublishedByCategory(): Promise<CategoryCount[]>;
  listRelated(productId: string, categorySlug: string, limit: number): Promise<ProductCard[]>;
  listBeforeAfter(categorySlug: string, limit: number): Promise<BeforeAfterPair[]>;
}
