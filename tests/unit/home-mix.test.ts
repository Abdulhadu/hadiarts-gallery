import { describe, expect, it } from "vitest";
import { interleaveByCategory } from "@/modules/catalog/home-mix";
import { makeCard } from "../fakes/fake-catalog-repository";

describe("interleaveByCategory", () => {
  it("takes one painting from each category in turn", () => {
    const a1 = makeCard(1, { categorySlug: "abstract" });
    const a2 = makeCard(2, { categorySlug: "abstract" });
    const n1 = makeCard(3, { categorySlug: "nature" });
    const c1 = makeCard(4, { categorySlug: "calligraphy" });
    expect(interleaveByCategory([a1, a2, n1, c1]).map((c) => c.id)).toEqual([a1.id, n1.id, c1.id, a2.id]);
  });

  it("returns an empty list for no paintings", () => {
    expect(interleaveByCategory([])).toEqual([]);
  });
});

describe("catalog service home lists", () => {
  it("keeps the requested slug order and drops unknown slugs", async () => {
    const { createCatalogService } = await import("@/modules/catalog/catalog-service");
    const { FakeCatalogRepository } = await import("../fakes/fake-catalog-repository");
    const service = createCatalogService(new FakeCatalogRepository([makeCard(1), makeCard(2)]));
    const result = await service.getBySlugs(["painting-2", "missing", "painting-1"]);
    expect(result.ok && result.data.map((c) => c.slug)).toEqual(["painting-2", "painting-1"]);
  });

  it("rejects an invalid slug list", async () => {
    const { createCatalogService } = await import("@/modules/catalog/catalog-service");
    const { FakeCatalogRepository } = await import("../fakes/fake-catalog-repository");
    const result = await createCatalogService(new FakeCatalogRepository([])).getBySlugs(["Bad Slug!"]);
    expect(result.ok).toBe(false);
  });
});
