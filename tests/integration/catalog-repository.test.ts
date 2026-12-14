import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

describe.skipIf(!url)("catalog repository (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
    const portraits = await t.categoryId("painting", "portraits");
    await t.insertProducts([
      {
        slug: t.slug("one"),
        title: "t_ One",
        categoryId: portraits,
        sortOrder: 1,
        status: "published",
        isFeatured: true,
      },
      { slug: t.slug("two"), title: "t_ Two", categoryId: portraits, sortOrder: 2, status: "published" },
      { slug: t.slug("three"), title: "t_ Three", categoryId: portraits, sortOrder: 3, status: "published" },
      { slug: t.slug("draft"), title: "t_ Draft", categoryId: portraits, sortOrder: 4, status: "draft" },
    ]);
    await t.insertMedia(t.slug("one"), [
      { cloudinaryId: "t_/one-detail", sortOrder: 2, kind: "detail" },
      { cloudinaryId: "t_/one-main", sortOrder: 1, kind: "main" },
    ]);
  });

  afterAll(async () => {
    await t?.cleanup();
  });

  it("pages published paintings in sort order with keyset pagination and skips drafts", async () => {
    const first = await t.repo.listPublished({ typeKey: "painting", categorySlug: "portraits", limit: 2 });
    expect(first.map((p) => p.slug)).toEqual([t.slug("one"), t.slug("two")]);
    const last = first.at(-1)!;
    const second = await t.repo.listPublished({
      typeKey: "painting",
      categorySlug: "portraits",
      after: { sortOrder: last.sortOrder, id: last.id },
      limit: 10,
    });
    expect(second.map((p) => p.slug)).toContain(t.slug("three"));
    expect(second.map((p) => p.slug)).not.toContain(t.slug("draft"));
  });

  it("attaches the first image by sort order as the card image", async () => {
    const rows = await t.repo.listPublished({ typeKey: "painting", categorySlug: "portraits", limit: 10 });
    expect(rows.find((p) => p.slug === t.slug("one"))?.media?.cloudinaryId).toBe("t_/one-main");
    expect(rows.find((p) => p.slug === t.slug("two"))?.media).toBeNull();
  });

  it("returns nothing for another category", async () => {
    const rows = await t.repo.listPublished({ typeKey: "painting", categorySlug: "nature", limit: 10 });
    expect(rows.some((p) => p.slug.startsWith(t.slug("")))).toBe(false);
  });

  it("finds a published painting by slug with all images, and hides drafts", async () => {
    const detail = await t.repo.findPublishedBySlug(t.slug("one"));
    expect(detail?.categoryName).toBe("Portraits");
    expect(detail?.media.map((m) => m.cloudinaryId)).toEqual(["t_/one-main", "t_/one-detail"]);
    expect(await t.repo.findPublishedBySlug(t.slug("draft"))).toBeNull();
  });

  it("lists only featured paintings that have a photo, so photo-less ones cannot crowd them out", async () => {
    const portraits = await t.categoryId("painting", "portraits");
    await t.insertProducts([
      {
        slug: t.slug("featured-bare"),
        title: "t_ Bare",
        categoryId: portraits,
        sortOrder: 0,
        status: "published",
        isFeatured: true,
      },
    ]);
    const featured = await t.repo.listFeatured(1);
    expect(featured.map((p) => p.slug)).toEqual([t.slug("one")]);
  });

  it("lists featured paintings", async () => {
    const featured = await t.repo.listFeatured(6);
    expect(featured.map((p) => p.slug)).toContain(t.slug("one"));
    expect(featured.map((p) => p.slug)).not.toContain(t.slug("two"));
  });
});

describe.skipIf(!url)("catalog visibility (database)", () => {
  let t: TestDb;
  let hidden: string;

  beforeAll(async () => {
    t = await createTestDb(url!);
    const result = await t.db.execute(
      sql`insert into categories (product_type_id, slug, name, sort_order, is_published)
          select id, ${t.slug("hidden-cat").replaceAll("_", "-")}, 'Hidden', 99, false from product_types where key = 'painting'
          returning id`,
    );
    hidden = (result as unknown as { rows: { id: string }[] }).rows[0]!.id;
    await t.insertProducts([
      {
        slug: t.slug("in-hidden"),
        title: "t_ Hidden",
        categoryId: hidden,
        sortOrder: 1,
        status: "published",
        isFeatured: true,
      },
    ]);
    await t.insertMedia(t.slug("in-hidden"), [{ cloudinaryId: "t_/hidden", sortOrder: 1, kind: "main" }]);
  });

  afterAll(async () => {
    await t?.deleteProductsWhereSlugStarts(t.slug(""));
    await t?.db.execute(sql`delete from categories where id = ${hidden}`);
    await t?.cleanup();
  });

  it("hides paintings in an unpublished category everywhere", async () => {
    const all = await t.repo.listPublished({ typeKey: "painting", limit: 200 });
    expect(all.map((p) => p.slug)).not.toContain(t.slug("in-hidden"));
    expect((await t.repo.listFeatured(200)).map((p) => p.slug)).not.toContain(t.slug("in-hidden"));
    expect(await t.repo.findPublishedBySlug(t.slug("in-hidden"))).toBeNull();
  });
});

describe.skipIf(!url)("home mix queries (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
    const nature = await t.categoryId("painting", "nature");
    await t.insertProducts([
      {
        slug: t.slug("n-bare"),
        title: "t_ Bare",
        categoryId: nature,
        sortOrder: -100,
        status: "published",
        isFeatured: true,
      },
      { slug: t.slug("n-plain"), title: "t_ Plain", categoryId: nature, sortOrder: -99, status: "published" },
      {
        slug: t.slug("n-star"),
        title: "t_ Star",
        categoryId: nature,
        sortOrder: -98,
        status: "published",
        isFeatured: true,
      },
      { slug: t.slug("n-draft"), title: "t_ Draft", categoryId: nature, sortOrder: -97, status: "draft" },
    ]);
    for (const name of ["n-plain", "n-star", "n-draft"]) {
      await t.insertMedia(t.slug(name), [{ cloudinaryId: `t_/${name}`, sortOrder: 1, kind: "main" }]);
    }
  });

  afterAll(async () => {
    await t?.cleanup();
  });

  it("takes the top paintings with a photo per category, featured first", async () => {
    const rows = await t.repo.listTopPerCategory(1);
    const nature = rows.filter((r) => r.categorySlug === "nature");
    expect(nature.map((r) => r.slug)).toEqual([t.slug("n-star")]);
    const perCategory = new Map<string, number>();
    for (const r of rows) perCategory.set(r.categorySlug, (perCategory.get(r.categorySlug) ?? 0) + 1);
    expect([...perCategory.values()].every((n) => n === 1)).toBe(true);
  });

  it("counts published paintings with a photo per category", async () => {
    const before = await t.repo.countPublishedByCategory();
    const nature = await t.categoryId("painting", "nature");
    await t.insertProducts([
      { slug: t.slug("n-extra"), title: "t_ Extra", categoryId: nature, sortOrder: 5, status: "published" },
    ]);
    await t.insertMedia(t.slug("n-extra"), [{ cloudinaryId: "t_/n-extra", sortOrder: 1, kind: "main" }]);
    const after = await t.repo.countPublishedByCategory();
    const count = (rows: typeof after) => rows.find((r) => r.categorySlug === "nature")?.count ?? 0;
    expect(count(after) - count(before)).toBe(1);
  });

  it("finds published paintings by slug and skips drafts", async () => {
    const rows = await t.repo.listBySlugs([t.slug("n-plain"), t.slug("n-draft"), "no-such"]);
    expect(rows.map((r) => r.slug)).toEqual([t.slug("n-plain")]);
  });
});
