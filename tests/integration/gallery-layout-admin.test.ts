import { randomUUID } from "node:crypto";
import { desc, gt } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { galleryLayouts } from "@/db/schema";
import {
  latestPublishedLayout,
  listLayoutPaintings,
  listLayoutRooms,
  publishLayout,
} from "@/modules/gallery3d/layout-repository";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const prefix = `qa-layout-${randomUUID().slice(0, 8)}`;

describe.skipIf(!url)("gallery layout admin repository (database)", () => {
  let t: TestDb;
  let before: number;

  beforeAll(async () => {
    t = await createTestDb(url!);
    const [top] = await t.db
      .select({ v: galleryLayouts.version })
      .from(galleryLayouts)
      .orderBy(desc(galleryLayouts.version))
      .limit(1);
    before = top?.v ?? 0;
    await t.insertProductRow({
      slug: `${prefix}-pub`,
      title: "Layout published",
      category: "nature",
      status: "published",
    });
    await t.insertProductRow({ slug: `${prefix}-draft`, title: "Layout draft", category: "nature", status: "draft" });
    await t.insertMedia(`${prefix}-pub`, [
      { cloudinaryId: "t_/layout", sortOrder: 1, kind: "main", width: 10, height: 10 },
    ]);
  });

  afterAll(async () => {
    await t?.db.delete(galleryLayouts).where(gt(galleryLayouts.version, before));
    await t?.deleteProductsWhereSlugStarts(prefix);
    await t?.cleanup();
  });

  it("lists the painting rooms in gallery order", async () => {
    const rooms = await listLayoutRooms(t.db);
    expect(rooms.map((r) => r.slug)).toEqual(["portraits", "abstract", "nature", "calligraphy"]);
  });

  it("lists published paintings only, with their room and thumbnail", async () => {
    const paintings = await listLayoutPaintings(t.db);
    const mine = paintings.filter((p) => p.title.startsWith("Layout"));
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ categorySlug: "nature", thumbId: "t_/layout" });
  });

  it("publishes each save as a new version, newest first", async () => {
    const id = await t.productId(`${prefix}-pub`);
    await publishLayout(t.db, { wings: [], featured: [] });
    await publishLayout(t.db, { wings: [], featured: [id] });
    expect((await latestPublishedLayout(t.db))?.featured).toEqual([id]);
    const [top] = await t.db
      .select({ v: galleryLayouts.version })
      .from(galleryLayouts)
      .orderBy(desc(galleryLayouts.version))
      .limit(1);
    expect(top!.v).toBe(before + 2);
  });
});
