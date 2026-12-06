import { beforeEach, describe, expect, it, vi } from "vitest";
import { createProductAdminService } from "@/modules/catalog/product-admin-service";
import { FakeProductWriter } from "../fakes/fake-product-admin-repository";

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

const categoryId = "11111111-1111-4111-8111-111111111111";
const now = new Date("2026-12-06T10:00:00Z");

const valid = {
  typeKey: "painting",
  categoryId,
  title: "Mère & Child",
  status: "draft",
  availability: "available",
  priceCents: 45000,
  attributes: { medium: "Oil on canvas", widthCm: 61, heightCm: 91, year: 2025 },
};

let repo: FakeProductWriter;
let service: ReturnType<typeof createProductAdminService>;

beforeEach(() => {
  repo = new FakeProductWriter();
  service = createProductAdminService(repo, () => now);
});

function expectCode(result: { ok: boolean; error?: { code: string } }, code: string) {
  expect(result.ok).toBe(false);
  expect(result.error?.code).toBe(code);
}

describe("createProduct", () => {
  it("creates a draft with a slug from the title and defaults applied", async () => {
    const result = await service.createProduct(valid);
    expect(result.ok && result.data.slug).toBe("mere-child");
    const row = [...repo.rows.values()][0]!;
    expect(row).toMatchObject({ currency: "USD", isFeatured: false, publishedAt: null });
    expect(row.attributes).toMatchObject({ frame: "none" });
  });

  it("uses a given slug after cleaning it", async () => {
    const result = await service.createProduct({ ...valid, slug: "Custom Slug!" });
    expect(result.ok && result.data.slug).toBe("custom-slug");
  });

  it("sets publishedAt when published, and allows no price", async () => {
    const { priceCents: _omit, ...noPrice } = valid;
    const result = await service.createProduct({ ...noPrice, status: "published" });
    expect(result.ok).toBe(true);
    expect([...repo.rows.values()][0]).toMatchObject({ publishedAt: now, priceCents: null });
  });

  it("refuses a slug that already exists", async () => {
    await service.createProduct(valid);
    expectCode(await service.createProduct(valid), "CONFLICT");
  });

  it("turns a database unique violation (23505) into CONFLICT", async () => {
    repo.failNextWith = Object.assign(new Error("duplicate key"), { code: "23505" });
    expectCode(await service.createProduct(valid), "CONFLICT");
  });

  it("turns a missing category (foreign key 23503) into VALIDATION", async () => {
    repo.failNextWith = Object.assign(new Error("violates foreign key"), { code: "23503" });
    expectCode(await service.createProduct(valid), "VALIDATION");
  });

  it("accepts a negative position so a painting can go before all others", async () => {
    const result = await service.createProduct({ ...valid, sortOrder: -2_000_000_000 });
    expect(result.ok).toBe(true);
  });

  it("refuses a position outside the database integer range", async () => {
    expectCode(await service.createProduct({ ...valid, sortOrder: 3_000_000_000 }), "VALIDATION");
  });

  it("refuses a negative price", async () => {
    expectCode(await service.createProduct({ ...valid, priceCents: -1 }), "VALIDATION");
  });

  it("refuses a lower-case currency", async () => {
    expectCode(await service.createProduct({ ...valid, currency: "usd" }), "VALIDATION");
  });

  it("refuses invalid painting attributes", async () => {
    expectCode(
      await service.createProduct({ ...valid, attributes: { ...valid.attributes, widthCm: -1 } }),
      "VALIDATION",
    );
  });

  it("refuses an unknown product type", async () => {
    expectCode(await service.createProduct({ ...valid, typeKey: "pottery" }), "NOT_FOUND");
  });

  it("refuses a title with no usable letters", async () => {
    expectCode(await service.createProduct({ ...valid, title: "!!" }), "VALIDATION");
  });
});

describe("updateProduct", () => {
  it("updates an existing product and keeps its own slug free", async () => {
    const created = await service.createProduct(valid);
    if (!created.ok) throw new Error("setup failed");
    const result = await service.updateProduct(created.data.id, { ...valid, title: "Mère & Child", summary: "New" });
    expect(result.ok).toBe(true);
    expect(repo.rows.get(created.data.id)?.summary).toBe("New");
  });

  it("keeps the stored slug when an edit renames the title but sends no slug", async () => {
    const created = await service.createProduct(valid);
    if (!created.ok) throw new Error("setup failed");
    const result = await service.updateProduct(created.data.id, { ...valid, title: "A new title" });
    expect(result.ok && result.data.slug).toBe("mere-child");
    expect(repo.rows.get(created.data.id)?.slug).toBe("mere-child");
  });

  it("changes the slug only when one is sent", async () => {
    const created = await service.createProduct(valid);
    if (!created.ok) throw new Error("setup failed");
    const result = await service.updateProduct(created.data.id, { ...valid, slug: "Fresh Slug" });
    expect(result.ok && result.data.slug).toBe("fresh-slug");
  });

  it("keeps the first publish date when a published painting is edited again", async () => {
    const created = await service.createProduct({ ...valid, status: "published" });
    if (!created.ok) throw new Error("setup failed");
    const later = createProductAdminService(repo, () => new Date("2027-03-01T00:00:00Z"));
    await later.updateProduct(created.data.id, { ...valid, status: "published", summary: "Typo fixed" });
    expect(repo.rows.get(created.data.id)?.publishedAt).toEqual(now);
  });

  it("clears the publish date when a painting goes back to draft", async () => {
    const created = await service.createProduct({ ...valid, status: "published" });
    if (!created.ok) throw new Error("setup failed");
    await service.updateProduct(created.data.id, { ...valid, status: "draft" });
    expect(repo.rows.get(created.data.id)?.publishedAt).toBeNull();
  });

  it("returns NOT_FOUND for a missing product", async () => {
    expectCode(await service.updateProduct("22222222-2222-4222-8222-222222222222", valid), "NOT_FOUND");
  });

  it("refuses an id that is not a UUID", async () => {
    expectCode(await service.updateProduct("abc", valid), "VALIDATION");
  });

  it("refuses taking another product's slug", async () => {
    await service.createProduct({ ...valid, slug: "taken" });
    const second = await service.createProduct({ ...valid, slug: "other" });
    if (!second.ok) throw new Error("setup failed");
    expectCode(await service.updateProduct(second.data.id, { ...valid, slug: "taken" }), "CONFLICT");
  });
});
