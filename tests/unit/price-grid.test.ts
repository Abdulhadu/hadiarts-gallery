import { describe, expect, it } from "vitest";
import { priceGrid } from "@/modules/commission/price-grid";
import { estimateText } from "@/modules/shipping/estimate-text";

const row = (sizeKey: string, base: number | null) => ({
  sizeKey,
  label: `${sizeKey} in`,
  widthCm: 41,
  heightCm: 51,
  basePriceCents: base,
  extraFigureCents: 8000,
  backgroundChangeCents: 4000,
  rushCents: 6000,
  isActive: true,
});

describe("price grid", () => {
  it("prices 1, 2 and 3 people or pets per size, and the extras", () => {
    expect(priceGrid([row("16x20", 30000)])).toEqual([
      {
        sizeKey: "16x20",
        label: "16x20 in",
        cm: "41 × 51 cm",
        figures: ["$300", "$380", "$460"],
        background: "+$40",
        rush: "+$60",
      },
    ]);
  });

  it("says Hadi will confirm for an unpriced size, never $0", () => {
    const [grid] = priceGrid([row("12x16", null)]);
    expect(grid!.figures).toEqual(["Hadi will confirm", "Hadi will confirm", "Hadi will confirm"]);
    expect(grid!.background).toBe("Ask Hadi");
  });

  it("shows free extras as included", () => {
    const [grid] = priceGrid([{ ...row("16x20", 30000), backgroundChangeCents: 0 }]);
    expect(grid!.background).toBe("Included");
  });
});

describe("shipping estimate text", () => {
  it("describes each package range, or why Hadi will quote", () => {
    expect(
      estimateText(
        { kind: "estimate", zone: "Europe", options: [{ packageType: "tube", minCents: 4500, maxCents: 6000 }] },
        "GB",
      ),
    ).toEqual(["Rolled in a tube: $45 to $60"]);
    expect(estimateText({ kind: "quote", reason: "no-zone" }, "PK")).toEqual([
      "Hadi will quote shipping to Pakistan with your invoice.",
    ]);
    expect(estimateText({ kind: "quote", reason: "too-large" }, "US")).toEqual([
      "This size ships specially. Hadi will quote shipping to United States with your invoice.",
    ]);
  });
});
