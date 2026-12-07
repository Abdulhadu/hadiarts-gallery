import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

describe.skipIf(!url)("client photos, related paintings and before-and-after (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
    const portraits = await t.categoryId("painting", "portraits");
    await t.insertProducts([
      { slug: t.slug("pair"), title: "t_ Pair", categoryId: portraits, sortOrder: 1, status: "published" },
      { slug: t.slug("only-ref"), title: "t_ OnlyRef", categoryId: portraits, sortOrder: 2, status: "published" },
    ]);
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
});
