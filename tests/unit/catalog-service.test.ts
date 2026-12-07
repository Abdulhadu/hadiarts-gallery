import { describe, expect, it, vi } from "vitest";
import { encodeCursor } from "@/lib/cursor";
import { createCatalogService } from "@/modules/catalog/catalog-service";
import { FakeCatalogRepository, makeCard } from "../fakes/fake-catalog-repository";

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

const cards = Array.from({ length: 70 }, (_, i) => makeCard(i + 1));

describe("listGallery", () => {
  it("defaults to 24 items and asks the repository for one extra", async () => {
    const repo = new FakeCatalogRepository(cards);
    const result = await createCatalogService(repo).listGallery({});
    expect(repo.queries[0]?.limit).toBe(25);
    expect(result.ok && result.data.items).toHaveLength(24);
  });

  it("caps the page size at 60", async () => {
    const repo = new FakeCatalogRepository(cards);
    await createCatalogService(repo).listGallery({ limit: 500 });
    expect(repo.queries[0]?.limit).toBe(61);
  });

  it("returns a next cursor only when more items exist, and it resumes after the last item", async () => {
    const service = createCatalogService(new FakeCatalogRepository(cards.slice(0, 5)));
    const first = await service.listGallery({ limit: 3 });
    if (!first.ok) throw new Error("expected ok");
    expect(first.data.items.map((c) => c.sortOrder)).toEqual([1, 2, 3]);
    expect(first.data.nextCursor).not.toBeNull();

    const second = await service.listGallery({ limit: 3, cursor: first.data.nextCursor! });
    if (!second.ok) throw new Error("expected ok");
    expect(second.data.items.map((c) => c.sortOrder)).toEqual([4, 5]);
    expect(second.data.nextCursor).toBeNull();
  });

  it("passes the category filter through", async () => {
    const repo = new FakeCatalogRepository([makeCard(1), makeCard(2, { categorySlug: "nature" })]);
    const result = await createCatalogService(repo).listGallery({ category: "nature" });
    expect(repo.queries[0]?.categorySlug).toBe("nature");
    expect(result.ok && result.data.items.map((c) => c.slug)).toEqual(["painting-2"]);
  });

  it("turns a tampered cursor into a VALIDATION failure, not a crash", async () => {
    const result = await createCatalogService(new FakeCatalogRepository(cards)).listGallery({ cursor: "abc%%" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("VALIDATION");
  });

  it("rejects a malformed category slug", async () => {
    const result = await createCatalogService(new FakeCatalogRepository(cards)).listGallery({ category: "../x" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("VALIDATION");
  });

  it("accepts a cursor produced by encodeCursor", async () => {
    const cursor = encodeCursor({ sortOrder: 68, id: makeCard(68).id });
    const result = await createCatalogService(new FakeCatalogRepository(cards)).listGallery({ cursor });
    expect(result.ok && result.data.items.map((c) => c.sortOrder)).toEqual([69, 70]);
  });
});

describe("getProduct", () => {
  it("returns NOT_FOUND for an unknown slug", async () => {
    const result = await createCatalogService(new FakeCatalogRepository(cards)).getProduct("missing");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("NOT_FOUND");
  });

  it("returns the product when it exists", async () => {
    const card = makeCard(1);
    const detail = {
      id: card.id,
      slug: card.slug,
      title: card.title,
      categorySlug: card.categorySlug,
      availability: card.availability,
      priceCents: card.priceCents,
      currency: card.currency,
      attributes: card.attributes,
      summary: null,
      story: null,
      categoryName: "Portraits",
      media: [],
    };
    const repo = new FakeCatalogRepository(cards, { "painting-1": detail });
    const result = await createCatalogService(repo).getProduct("painting-1");
    expect(result.ok && result.data.title).toBe("Painting 1");
  });
});

describe("getFeatured", () => {
  it("returns at most 6 paintings", async () => {
    const result = await createCatalogService(new FakeCatalogRepository(cards)).getFeatured();
    expect(result.ok && result.data).toHaveLength(6);
  });
});

describe("related and before-and-after", () => {
  it("asks for 4 related paintings in the painting's category", async () => {
    const repo = new FakeCatalogRepository([makeCard(1), makeCard(2, { categorySlug: "nature" })]);
    const result = await createCatalogService(repo).getRelated(makeCard(1).id, "portraits");
    expect(result.ok && result.data.map((c) => c.slug)).toEqual(["painting-2"]);
    expect(repo.relatedQueries).toEqual([{ productId: makeCard(1).id, categorySlug: "portraits", limit: 4 }]);
  });

  it("refuses a malformed painting id", async () => {
    const result = await createCatalogService(new FakeCatalogRepository([])).getRelated("nope", "portraits");
    expect(!result.ok && result.error.code).toBe("VALIDATION");
  });

  it("returns up to 3 before-and-after pairs for a category", async () => {
    const repo = new FakeCatalogRepository([]);
    const result = await createCatalogService(repo).getBeforeAfter("portraits");
    expect(result.ok && result.data).toEqual([]);
    expect(repo.pairQueries).toEqual([{ categorySlug: "portraits", limit: 3 }]);
  });
});
