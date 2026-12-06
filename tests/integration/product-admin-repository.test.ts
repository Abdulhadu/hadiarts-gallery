import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { products } from "@/db/schema";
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
      slug: t.slug("repo-write"),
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
    expect(await repo.slugExists(t.slug("repo-write"))).toBe(true);
    expect(await repo.slugExists(t.slug("repo-write"), id)).toBe(false);
  });

  it("lets the unique index reject a duplicate slug with code 23505", async () => {
    await expect(repo.insert(row)).rejects.toSatisfy(
      (e: unknown) =>
        JSON.stringify(e).includes("23505") || String((e as { cause?: { code?: string } }).cause?.code) === "23505",
    );
  });

  it("maps a real duplicate-slug race to CONFLICT through the service", async () => {
    await repo.insert({ ...row, slug: `${t.qaPrefix}race` });
    const racing = { ...repo, slugExists: async () => false };
    const service = createProductAdminService(racing);
    const input = {
      typeKey: "painting",
      categoryId: row.categoryId,
      title: "t_ Race",
      slug: `${t.qaPrefix}race`,
      attributes: row.attributes,
    };
    const result = await service.createProduct(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("CONFLICT");
  });

  it("updates an existing product and returns false for a missing one", async () => {
    const { id } = await repo.insert({ ...row, slug: t.slug("repo-update") });
    const { publishedAt: _publishedAt, ...base } = row;
    const update = { ...base, slug: t.slug("repo-update"), title: "t_ Updated", publishAt: null };
    expect(await repo.update(id, update)).toEqual({ slug: t.slug("repo-update") });
    expect(await repo.update("22222222-2222-4222-8222-222222222222", update)).toBeNull();
  });

  it("keeps the slug and first publish date across later edits", async () => {
    const first = new Date("2026-01-01T00:00:00Z");
    const { id } = await repo.insert({ ...row, slug: t.slug("keep"), status: "published", publishedAt: first });
    const { slug: _slug, publishedAt: _publishedAt, ...base } = row;
    const saved = await repo.update(id, { ...base, title: "t_ Renamed", status: "published", publishAt: new Date() });
    expect(saved?.slug).toBe(t.slug("keep"));
    const [stored] = await t.db.select().from(products).where(eq(products.id, id));
    expect(stored?.publishedAt?.toISOString()).toBe(first.toISOString());
    expect(stored?.title).toBe("t_ Renamed");
  });

  it("refuses a category that belongs to another product type", async () => {
    await expect(repo.insert({ ...row, slug: t.slug("wrong-type"), typeKey: "crochet" })).rejects.toMatchObject({
      code: "VALIDATION",
    });
  });
});
