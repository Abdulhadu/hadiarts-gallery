import { describe, expect, it } from "vitest";
import type { CatalogReader, ListPublishedQuery, ProductCard } from "@/modules/catalog/catalog-types";
import { collectGalleryInput, MAX_PAINTINGS } from "@/modules/gallery3d/gallery-data";

function card(n: number, categorySlug = "portraits", media = true): ProductCard {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    slug: `p${n}`,
    title: `Painting ${n}`,
    categorySlug,
    availability: "available",
    priceCents: 50000,
    currency: "USD",
    attributes: { widthCm: 60, heightCm: 80 },
    media: media ? { cloudinaryId: `hadiarts/p${n}`, width: 800, height: 1000, alt: `Painting ${n}` } : null,
    sortOrder: n,
  };
}

function reader(all: ProductCard[], featured: ProductCard[] = []) {
  const calls: ListPublishedQuery[] = [];
  const r: CatalogReader = {
    async listPublished(q) {
      calls.push(q);
      const start = q.after ? all.findIndex((c) => c.id === q.after!.id) + 1 : 0;
      return all.slice(start, start + q.limit);
    },
    async findPublishedBySlug() {
      return null;
    },
    async listFeatured() {
      return featured;
    },
    async listTopPerCategory() {
      return [];
    },
    async listBySlugs() {
      return [];
    },
    async countPublishedByCategory() {
      return [];
    },
    async listRelated() {
      return [];
    },
    async listBeforeAfter() {
      return [];
    },
  };
  return { r, calls };
}

describe("collectGalleryInput", () => {
  it("pages through every published painting and groups them into wings in category order", async () => {
    const all = [
      ...Array.from({ length: 70 }, (_, i) => card(i + 1, "nature")),
      card(200, "portraits"),
      card(201, "abstract"),
    ];
    const { r, calls } = reader(all);
    const input = await collectGalleryInput(r, "demo", null);
    expect(calls.length).toBeGreaterThan(1);
    expect(input.wings.map((w) => [w.slug, w.paintings.length])).toEqual([
      ["portraits", 1],
      ["abstract", 1],
      ["nature", 70],
      ["calligraphy", 0],
    ]);
  });

  it("stops at the cap", async () => {
    const all = Array.from({ length: MAX_PAINTINGS + 40 }, (_, i) => card(i + 1));
    const input = await collectGalleryInput(reader(all).r, "demo", null);
    expect(input.wings[0]!.paintings).toHaveLength(MAX_PAINTINGS);
  });

  it("skips paintings without a photo and shows featured ones only in the lobby", async () => {
    const all = [card(1), card(2, "portraits", false), card(3)];
    const input = await collectGalleryInput(reader(all, [card(3)]).r, "demo", null);
    expect(input.featured.map((p) => p.slug)).toEqual(["p3"]);
    expect(input.wings[0]!.paintings.map((p) => p.slug)).toEqual(["p1"]);
  });

  it("builds the image, link, size label and price", async () => {
    const input = await collectGalleryInput(reader([card(1)]).r, "demo", null);
    const p = input.wings[0]!.paintings[0]!;
    expect(p.imageUrl).toBe("https://res.cloudinary.com/demo/image/upload/c_limit,w_1024,q_auto,f_jpg/hadiarts/p1");
    expect(p.imageUrlSharp).toBe(
      "https://res.cloudinary.com/demo/image/upload/c_limit,w_2048,q_auto,f_jpg/hadiarts/p1",
    );
    expect(p.href).toBe("/art/p1");
    expect(p.label).toContain("60 × 80 cm");
    expect(p.price).toBe("$500");
    expect(p.widthCm).toBe(60);
    expect(p.frame).toBe("walnut");
  });

  it("carries the frame Hadi chose", async () => {
    const gold = { ...card(1), attributes: { widthCm: 60, heightCm: 80, frame: "gold" } };
    const input = await collectGalleryInput(reader([gold]).r, "demo", null);
    expect(input.wings[0]!.paintings[0]!.frame).toBe("gold");
  });

  it("follows the saved layout order and ignores ids it does not know", async () => {
    const all = [card(1), card(2), card(3), card(4)];
    const layout = {
      featured: [card(4).id, "00000000-0000-4000-8000-999999999999"],
      wings: [{ categoryId: "x", productIds: [card(3).id, card(1).id] }],
    };
    const input = await collectGalleryInput(reader(all, [card(1)]).r, "demo", layout);
    expect(input.featured.map((p) => p.slug)).toEqual(["p4"]);
    expect(input.wings[0]!.paintings.map((p) => p.slug)).toEqual(["p3", "p1", "p2"]);
  });
});
