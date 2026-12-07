import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { products } from "@/db/schema";
import { assignFrames, frameForCategory } from "@/modules/catalog/assign-frames";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

describe("frameForCategory", () => {
  it("gives portraits gold, abstract black and everything else walnut", () => {
    expect(frameForCategory("portraits")).toBe("gold");
    expect(frameForCategory("abstract")).toBe("black");
    expect(frameForCategory("nature")).toBe("walnut");
    expect(frameForCategory(null)).toBe("walnut");
  });
});

describe.skipIf(!url)("assignFrames (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
    const portraits = await t.categoryId("painting", "portraits");
    const abstract = await t.categoryId("painting", "abstract");
    await t.insertProducts([
      { slug: t.slug("p"), title: "t_ P", categoryId: portraits, sortOrder: 1, status: "published" },
      { slug: t.slug("a"), title: "t_ A", categoryId: abstract, sortOrder: 2, status: "published" },
      { slug: t.slug("kept"), title: "t_ Kept", categoryId: portraits, sortOrder: 3, status: "published" },
    ]);
    await t.db
      .update(products)
      .set({ attributes: { frame: "black", medium: "Oil" } })
      .where(eq(products.slug, t.slug("kept")));
  });

  afterAll(async () => {
    await t?.cleanup();
  });

  async function frameOf(slug: string) {
    const [row] = await t.db.select({ a: products.attributes }).from(products).where(eq(products.slug, slug));
    return row!.a;
  }

  it("fills missing frames from the category and never overwrites a chosen frame", async () => {
    const changed = await assignFrames(t.db, { apply: true });
    expect(changed).toEqual(
      expect.arrayContaining([
        { slug: t.slug("p"), frame: "gold" },
        { slug: t.slug("a"), frame: "black" },
      ]),
    );
    expect(changed.find((c) => c.slug === t.slug("kept"))).toBeUndefined();
    expect((await frameOf(t.slug("p"))).frame).toBe("gold");
    expect(await frameOf(t.slug("kept"))).toEqual({ frame: "black", medium: "Oil" });
  });

  it("dry run reports without writing and treats 'none' as unset", async () => {
    await t.db
      .update(products)
      .set({ attributes: { frame: "none" } })
      .where(eq(products.slug, t.slug("a")));
    const changed = await assignFrames(t.db, { apply: false });
    expect(changed).toContainEqual({ slug: t.slug("a"), frame: "black" });
    expect((await frameOf(t.slug("a"))).frame).toBe("none");
  });
});
