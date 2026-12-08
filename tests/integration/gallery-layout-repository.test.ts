import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { galleryLayouts } from "@/db/schema";
import { latestPublishedLayout } from "@/modules/gallery3d/layout-repository";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const base = 1_000_000 + Math.floor(Math.random() * 1_000_000);
const versions = [base, base + 1, base + 2];

describe.skipIf(!url)("gallery layout repository (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
  });

  afterAll(async () => {
    await t.db.delete(galleryLayouts).where(inArray(galleryLayouts.version, versions));
    await t?.cleanup();
  });

  it("returns null when nothing is published", async () => {
    await t.db.insert(galleryLayouts).values({ version: base + 2, layout: { wings: [], featured: ["draft"] } });
    expect(await latestPublishedLayout(t.db)).toBeNull();
  });

  it("returns the newest published layout, ignoring drafts", async () => {
    const now = new Date();
    await t.db.insert(galleryLayouts).values([
      { version: base, layout: { wings: [], featured: ["old"] }, publishedAt: now },
      { version: base + 1, layout: { wings: [], featured: ["new"] }, publishedAt: now },
    ]);
    expect((await latestPublishedLayout(t.db))?.featured).toEqual(["new"]);
  });
});
