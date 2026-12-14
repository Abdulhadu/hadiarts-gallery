import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAdminCatalogRepository } from "@/modules/catalog/admin-catalog-repository";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

describe.skipIf(!url)("admin catalog repository (database)", () => {
  let t: TestDb;
  let repo: ReturnType<typeof createAdminCatalogRepository>;

  beforeAll(async () => {
    t = await createTestDb(url!);
    repo = createAdminCatalogRepository(t.db);
    const nature = await t.categoryId("painting", "nature");
    await t.insertProducts([
      { slug: t.slug("admin-draft"), title: "t_ Admin draft", categoryId: nature, sortOrder: 1, status: "draft" },
      { slug: t.slug("admin-live"), title: "t_ Admin live", categoryId: nature, sortOrder: 2, status: "published" },
    ]);
    await t.insertMedia(t.slug("admin-live"), [
      { cloudinaryId: "t_/live-b", sortOrder: 2, kind: "detail" },
      { cloudinaryId: "t_/live-a", sortOrder: 1, kind: "main" },
    ]);
  });

  afterAll(async () => {
    await t?.cleanup();
  });

  it("lists drafts and published paintings with their main photo and photo count", async () => {
    const rows = (await repo.listForAdmin()).filter((r) => r.slug.startsWith(t.slug("")));
    expect(rows.map((r) => [r.slug, r.status, r.photoCount, r.mainImage?.cloudinaryId ?? null])).toEqual([
      [t.slug("admin-draft"), "draft", 0, null],
      [t.slug("admin-live"), "published", 2, "t_/live-a"],
    ]);
    expect(rows[1]?.categoryName).toBe("Nature");
  });

  it("loads one painting for editing with its photos in order", async () => {
    const id = await t.productId(t.slug("admin-live"));
    const detail = await repo.getForEdit(id);
    expect(detail?.title).toBe("t_ Admin live");
    expect(detail?.images.map((i) => i.cloudinaryId)).toEqual(["t_/live-a", "t_/live-b"]);
    expect(detail?.images[0]?.orientation).toBe("portrait");
  });

  it("returns null for an unknown painting", async () => {
    expect(await repo.getForEdit("22222222-2222-4222-8222-222222222222")).toBeNull();
  });

  it("lists painting categories in their order", async () => {
    const cats = await repo.listCategories("painting");
    expect(cats.map((c) => c.slug)).toEqual(["portraits", "abstract", "nature", "calligraphy"]);
  });
});
