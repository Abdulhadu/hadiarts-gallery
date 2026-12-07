import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

describe.skipIf(!url)("client photos, related paintings and before-and-after (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
    const portraits = await t.categoryId("painting", "portraits");
    const abstract = await t.categoryId("painting", "abstract");
    await t.insertProducts([
      { slug: t.slug("pair"), title: "t_ Pair", categoryId: portraits, sortOrder: 1, status: "published" },
      { slug: t.slug("only-ref"), title: "t_ OnlyRef", categoryId: portraits, sortOrder: 2, status: "published" },
      { slug: t.slug("p3"), title: "t_ P3", categoryId: portraits, sortOrder: 3, status: "published" },
      { slug: t.slug("p-draft"), title: "t_ PDraft", categoryId: portraits, sortOrder: 4, status: "draft" },
      { slug: t.slug("a1"), title: "t_ A1", categoryId: abstract, sortOrder: 1, status: "published" },
    ]);
    for (const name of ["p3", "p-draft", "a1"])
      await t.insertMedia(t.slug(name), [{ cloudinaryId: `t_/${name}`, sortOrder: 1, kind: "main" }]);
    await t.insertMedia(t.slug("pair"), [
      { cloudinaryId: "t_/pair-client", sortOrder: 1, kind: "reference" },
      { cloudinaryId: "t_/pair-painting", sortOrder: 2, kind: "main" },
    ]);
    await t.insertMedia(t.slug("only-ref"), [{ cloudinaryId: "t_/only-client", sortOrder: 1, kind: "reference" }]);
  });

  afterAll(async () => {
    await t?.cleanup();
  });

  it("never uses a client photo as the card image", async () => {
    const rows = await t.repo.listPublished({ typeKey: "painting", categorySlug: "portraits", limit: 100 });
    expect(rows.find((r) => r.slug === t.slug("pair"))?.media?.cloudinaryId).toBe("t_/pair-painting");
    expect(rows.find((r) => r.slug === t.slug("only-ref"))?.media).toBeNull();
  });

  it("lists related paintings: same category first, never itself, drafts or photo-less ones", async () => {
    const pair = await t.repo.findPublishedBySlug(t.slug("pair"));
    const related = await t.repo.listRelated(pair!.id, "portraits", 200);
    const mine = related.map((r) => r.slug).filter((s) => s.startsWith(t.slug("")));
    expect(mine).toContain(t.slug("p3"));
    expect(mine).toContain(t.slug("a1"));
    expect(mine).not.toContain(t.slug("pair"));
    expect(mine).not.toContain(t.slug("p-draft"));
    expect(mine).not.toContain(t.slug("only-ref"));
    expect(mine.indexOf(t.slug("p3"))).toBeLessThan(mine.indexOf(t.slug("a1")));
    const firstOther = related.findIndex((r) => r.categorySlug !== "portraits");
    if (firstOther >= 0) expect(related.slice(firstOther).every((r) => r.categorySlug !== "portraits")).toBe(true);
    expect(related.every((r) => r.media !== null)).toBe(true);
    expect(await t.repo.listRelated(pair!.id, "portraits", 2)).toHaveLength(2);
  });

  it("lists before-and-after pairs only for paintings with both a client photo and a painting photo", async () => {
    const pairs = await t.repo.listBeforeAfter("portraits", 50);
    const mine = pairs.filter((p) => p.slug.startsWith(t.slug("")));
    expect(mine).toEqual([
      expect.objectContaining({
        slug: t.slug("pair"),
        before: expect.objectContaining({ cloudinaryId: "t_/pair-client" }),
        after: expect.objectContaining({ cloudinaryId: "t_/pair-painting" }),
      }),
    ]);
    expect((await t.repo.listBeforeAfter("abstract", 50)).some((p) => p.slug.startsWith(t.slug("")))).toBe(false);
  });
});
