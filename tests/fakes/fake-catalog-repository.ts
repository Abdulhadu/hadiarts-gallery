import type { CatalogReader, ListPublishedQuery, ProductCard, ProductDetail } from "@/modules/catalog/catalog-types";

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
}
