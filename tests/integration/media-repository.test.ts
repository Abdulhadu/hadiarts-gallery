import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMediaRepository } from "@/modules/media/media-repository";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

const image = (n: number, width = 1200, height = 1500) => ({
  cloudinaryId: `t_/media-${n}`,
  width,
  height,
  alt: `Photo ${n}`,
});

describe.skipIf(!url)("media repository (database)", () => {
  let t: TestDb;
  let repo: ReturnType<typeof createMediaRepository>;
  let productId: string;

  beforeAll(async () => {
    t = await createTestDb(url!);
    repo = createMediaRepository(t.db);
    const abstract = await t.categoryId("painting", "abstract");
    await t.insertProducts([
      { slug: t.slug("media"), title: "t_ Media", categoryId: abstract, sortOrder: 1, status: "draft" },
    ]);
    productId = await t.productId(t.slug("media"));
  });

  afterAll(async () => {
    await t?.cleanup();
  });

  it("adds photos at the end with their orientation", async () => {
    const first = await repo.addIfRoom(productId, image(1, 1000, 1000), 12);
    const second = await repo.addIfRoom(productId, image(2, 1600, 900), 12);
    expect(first?.orientation).toBe("square");
    expect(second?.orientation).toBe("landscape");
    expect((await repo.list(productId)).map((i) => i.cloudinaryId)).toEqual(["t_/media-1", "t_/media-2"]);
  });

  it("never passes the limit when several uploads finish at once", async () => {
    const results = await Promise.all([3, 4, 5, 6].map((n) => repo.addIfRoom(productId, image(n), 4)));
    expect(results.filter(Boolean)).toHaveLength(2);
    expect(await repo.list(productId)).toHaveLength(4);
  });

  it("reorders in one go and refuses a list that does not match", async () => {
    const before = await repo.list(productId);
    const reversed = [...before].reverse().map((i) => i.id);
    expect(await repo.reorder(productId, reversed)).toBe(true);
    expect((await repo.list(productId)).map((i) => i.id)).toEqual(reversed);
    expect(await repo.reorder(productId, reversed.slice(1))).toBe(false);
    expect((await repo.list(productId)).map((i) => i.id)).toEqual(reversed);
  });

  it("updates the description and removes a photo", async () => {
    const [first] = await repo.list(productId);
    expect(await repo.updateAlt(productId, first!.id, "New text")).toBe(true);
    expect(await repo.remove(productId, first!.id)).toEqual({ cloudinaryId: first!.cloudinaryId });
    expect(await repo.remove(productId, first!.id)).toBeNull();
  });

  it("sets a photo's kind only for its own painting", async () => {
    const [first] = await repo.list(productId);
    expect(first!.kind).toBe("main");
    expect(await repo.setKind(productId, first!.id, "reference")).toBe(true);
    expect((await repo.list(productId))[0]!.kind).toBe("reference");
    expect(await repo.setKind("33333333-3333-4333-8333-333333333333", first!.id, "detail")).toBe(false);
    expect((await repo.list(productId))[0]!.kind).toBe("reference");
  });
});
