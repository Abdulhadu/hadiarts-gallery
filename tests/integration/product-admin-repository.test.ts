import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createProductAdminRepository } from "@/modules/catalog/product-admin-repository";
import { createProductAdminService } from "@/modules/catalog/product-admin-service";
import type { NewProductRow } from "@/modules/catalog/product-admin-types";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

describe.skipIf(!url)("product admin repository (database)", () => {
  let t: TestDb;
  let repo: ReturnType<typeof createProductAdminRepository>;
  let row: NewProductRow;

  beforeAll(async () => {
    t = await createTestDb(url!);
    repo = createProductAdminRepository(t.db);
    row = {
      typeKey: "painting",
      categoryId: await t.categoryId("painting", "abstract"),
      slug: "t_repo-write",
      title: "t_ Repo write",
      summary: null,
      story: null,
      status: "draft",
      availability: "available",
      priceCents: 12000,
      currency: "USD",
      attributes: { medium: "Oil", widthCm: 30, heightCm: 40, year: 2025, frame: "none" },
      isFeatured: false,
      sortOrder: 0,
      publishedAt: null,
    };
  });

  afterAll(async () => {
    await t?.cleanup();
  });

  it("inserts, reports the slug as taken, and frees it for the same product", async () => {
    const { id } = await repo.insert(row);
    expect(await repo.slugExists("t_repo-write")).toBe(true);
    expect(await repo.slugExists("t_repo-write", id)).toBe(false);
  });

  it("lets the unique index reject a duplicate slug with code 23505", async () => {
    await expect(repo.insert(row)).rejects.toSatisfy(
      (e: unknown) =>
        JSON.stringify(e).includes("23505") || String((e as { cause?: { code?: string } }).cause?.code) === "23505",
    );
  });

  it("maps a real duplicate-slug race to CONFLICT through the service", async () => {
    await repo.insert({ ...row, slug: "t-qa-race" });
    const racing = { ...repo, slugExists: async () => false };
    const service = createProductAdminService(racing);
    const input = {
      typeKey: "painting",
      categoryId: row.categoryId,
      title: "t_ Race",
      slug: "t-qa-race",
      attributes: row.attributes,
    };
    const result = await service.createProduct(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("CONFLICT");
  });

  it("updates an existing product and returns false for a missing one", async () => {
    const { id } = await repo.insert({ ...row, slug: "t_repo-update" });
    expect(await repo.update(id, { ...row, slug: "t_repo-update", title: "t_ Updated" })).toBe(true);
    expect(await repo.update("22222222-2222-4222-8222-222222222222", row)).toBe(false);
  });

  it("refuses a category that belongs to another product type", async () => {
    await expect(repo.insert({ ...row, slug: "t_wrong-type", typeKey: "crochet" })).rejects.toMatchObject({
      code: "VALIDATION",
    });
  });
});
