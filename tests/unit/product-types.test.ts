import { describe, expect, it } from "vitest";
import { getProductType, listProductTypes, parseAttributes } from "@/modules/catalog/product-types";
import { paintingWallSizeM } from "@/modules/catalog/product-types/painting";

describe("product type registry", () => {
  it("registers painting enabled and crochet disabled", () => {
    const keys = listProductTypes().map((t) => [t.key, t.enabledByDefault]);
    expect(keys).toEqual([
      ["painting", true],
      ["crochet", false],
    ]);
  });

  it("returns undefined for an unknown type", () => {
    expect(getProductType("pottery")).toBeUndefined();
  });

  it("validates painting attributes", () => {
    const attrs = parseAttributes("painting", {
      medium: "Oil on canvas",
      widthCm: 61,
      heightCm: 91,
      year: 2025,
      frame: "gold",
    });
    expect(attrs.frame).toBe("gold");
  });

  it("allows a painting without a year", () => {
    const attrs = parseAttributes("painting", { medium: "Oil on canvas", widthCm: 60, heightCm: 50 });
    expect(attrs.year).toBeUndefined();
  });

  it("rejects invalid painting attributes with a VALIDATION error", () => {
    expect(() => parseAttributes("painting", { medium: "Oil", widthCm: -1 })).toThrowError(
      expect.objectContaining({ code: "VALIDATION" }),
    );
  });

  it("rejects an unknown product type", () => {
    expect(() => parseAttributes("pottery", {})).toThrowError(expect.objectContaining({ code: "NOT_FOUND" }));
  });

  it("converts painting size to metres for the 3D wall", () => {
    expect(paintingWallSizeM({ widthCm: 61, heightCm: 91 })).toEqual({ width: 0.61, height: 0.91 });
  });
});
