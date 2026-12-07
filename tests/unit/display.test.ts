import { describe, expect, it } from "vitest";
import { dimensionsLabel, frameFor, galleryCards, priceLabel } from "@/modules/catalog/display";
import { makeCard } from "../fakes/fake-catalog-repository";

describe("dimensionsLabel", () => {
  it("shows inches first for US buyers, then centimetres", () => {
    expect(dimensionsLabel({ widthCm: 60, heightCm: 50 })).toBe("24 × 20 in (60 × 50 cm)");
  });

  it("returns null without a size", () => {
    expect(dimensionsLabel({})).toBeNull();
  });
});

describe("priceLabel", () => {
  it("formats a price and says when there is none", () => {
    expect(priceLabel(120000, "USD")).toBe("$1,200");
    expect(priceLabel(null, "USD")).toBe("Price on request");
  });
});

describe("galleryCards", () => {
  it("keeps paintings without a photo and builds sized images for the rest", () => {
    const media = { cloudinaryId: "hadiarts/paintings/a", width: 900, height: 1400, alt: "A" };
    const [withPhoto, withoutPhoto] = galleryCards(
      [
        makeCard(1, { media, attributes: { medium: "Oil on canvas", widthCm: 60, heightCm: 90 } }),
        makeCard(2, { media: null, priceCents: null }),
      ],
      "demo",
    );
    expect(withPhoto).toMatchObject({
      href: "/art/painting-1",
      label: "Oil on canvas, 24 × 35 in (60 × 90 cm)",
      price: "$300",
      image: { width: 900, height: 1400, alt: "A" },
    });
    expect(withPhoto?.image?.srcSet).toContain("1200w");
    expect(withoutPhoto).toMatchObject({ image: null, price: "Price on request" });
  });
});

describe("frameFor", () => {
  it("uses the painting's own frame and a walnut display frame when it has none", () => {
    expect(frameFor({ frame: "gold" })).toBe("gold");
    expect(frameFor({ frame: "black" })).toBe("black");
    expect(frameFor({ frame: "none" })).toBe("walnut");
    expect(frameFor({})).toBe("walnut");
  });
});

describe("painting frame choices", () => {
  it("lets the studio choose walnut, gold or black and shows walnut for 'none'", async () => {
    const { FRAMES, paintingAttributes } = await import("@/modules/catalog/product-types/painting");
    expect(FRAMES).toEqual(expect.arrayContaining(["walnut", "gold", "black"]));
    expect(paintingAttributes.parse({ medium: "Oil", widthCm: 1, heightCm: 1, frame: "walnut" }).frame).toBe("walnut");
    expect(frameFor({ frame: "none" })).toBe("walnut");
  });
});
