import type {
  BeforeAfterPair,
  CatalogReader,
  ListPublishedQuery,
  ProductCard,
  ProductDetail,
} from "@/modules/catalog/catalog-types";

export function makeCard(n: number, overrides: Partial<ProductCard> = {}): ProductCard {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    slug: `painting-${n}`,
    title: `Painting ${n}`,
    categorySlug: "portraits",
    availability: "available",
    priceCents: 30000,
    currency: "USD",
    attributes: {},
    media: null,
    sortOrder: n,
    ...overrides,
  };
}

export class FakeCatalogRepository implements CatalogReader {
  readonly queries: ListPublishedQuery[] = [];
  readonly relatedQueries: { productId: string; categorySlug: string; limit: number }[] = [];
  readonly pairQueries: { categorySlug: string; limit: number }[] = [];

  constructor(
    private readonly cards: ProductCard[],
    private readonly details: Record<string, ProductDetail> = {},
  ) {}

  async listPublished(query: ListPublishedQuery): Promise<ProductCard[]> {
    this.queries.push(query);
    return this.cards
      .filter((card) => !query.categorySlug || card.categorySlug === query.categorySlug)
      .filter(
        (card) =>
          !query.after ||
          card.sortOrder > query.after.sortOrder ||
          (card.sortOrder === query.after.sortOrder && card.id > query.after.id),
      )
      .slice(0, query.limit);
  }

  async findPublishedBySlug(slug: string): Promise<ProductDetail | null> {
    return this.details[slug] ?? null;
  }

  async listFeatured(limit: number): Promise<ProductCard[]> {
    return this.cards.slice(0, limit);
  }

  async listTopPerCategory(perCategory: number): Promise<ProductCard[]> {
    const counts = new Map<string, number>();
    return this.cards.filter((card) => {
      const seen = counts.get(card.categorySlug) ?? 0;
      counts.set(card.categorySlug, seen + 1);
      return seen < perCategory;
    });
  }

  async countPublishedByCategory() {
    const counts = new Map<string, number>();
    for (const card of this.cards) counts.set(card.categorySlug, (counts.get(card.categorySlug) ?? 0) + 1);
    return [...counts].map(([categorySlug, count]) => ({ categorySlug, count }));
  }

  async listBySlugs(slugs: readonly string[]): Promise<ProductCard[]> {
    return this.cards.filter((card) => slugs.includes(card.slug));
  }

  async listRelated(productId: string, categorySlug: string, limit: number): Promise<ProductCard[]> {
    this.relatedQueries.push({ productId, categorySlug, limit });
    return this.cards.filter((c) => c.id !== productId).slice(0, limit);
  }

  async listBeforeAfter(categorySlug: string, limit: number): Promise<BeforeAfterPair[]> {
    this.pairQueries.push({ categorySlug, limit });
    return [];
  }
}
