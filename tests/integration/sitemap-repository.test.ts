import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listSitemapPaintings } from "@/modules/seo/sitemap-repository";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const prefix = `qa-sitemap-${randomUUID().slice(0, 8)}`;

describe.skipIf(!url)("sitemap repository (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
    await t.insertProductRow({
      slug: `${prefix}-pub`,
      title: "Sitemap published",
      category: "nature",
      status: "published",
    });
    await t.insertProductRow({ slug: `${prefix}-draft`, title: "Sitemap draft", category: "nature", status: "draft" });
  });

  afterAll(async () => {
    await t?.deleteProductsWhereSlugStarts(prefix);
    await t?.cleanup();
  });

  it("lists published paintings with when they last changed, and never drafts", async () => {
    const rows = (await listSitemapPaintings(t.db)).filter((r) => r.slug.startsWith(prefix));
    expect(rows.map((r) => r.slug)).toEqual([`${prefix}-pub`]);
    expect(rows[0]!.updatedAt).toBeInstanceOf(Date);
  });
});
