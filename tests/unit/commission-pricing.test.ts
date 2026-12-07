import { describe, expect, it } from "vitest";
import { quoteCommission, type PriceOption } from "@/modules/commission/pricing";

const priced: PriceOption = {
  sizeKey: "16x20",
  label: "16 × 20 in",
  basePriceCents: 30000,
  extraFigureCents: 8000,
  backgroundChangeCents: 4000,
  rushCents: 6000,
};

describe("quoteCommission", () => {
  it("prices one figure with no extras at the base price", () => {
    expect(quoteCommission(priced, { figures: 1, background: false, rush: false })).toEqual({
      totalCents: 30000,
      lines: [{ label: "16 × 20 in painting", cents: 30000 }],
    });
  });

  it("adds each figure after the first, background change and rush", () => {
    const quote = quoteCommission(priced, { figures: 3, background: true, rush: true });
    expect(quote.lines).toEqual([
      { label: "16 × 20 in painting", cents: 30000 },
      { label: "2 extra figures", cents: 16000 },
      { label: "Background change", cents: 4000 },
      { label: "Rush (faster delivery)", cents: 6000 },
    ]);
    expect(quote.totalCents).toBe(56000);
  });

  it("never shows a total for a size Hadi has not priced", () => {
    const quote = quoteCommission({ ...priced, basePriceCents: null }, { figures: 2, background: true, rush: false });
    expect(quote.totalCents).toBeNull();
    expect(quote.lines.every((l) => l.cents === null)).toBe(true);
  });

  it("keeps a chosen extra that costs nothing at zero and says 1 extra figure in the singular", () => {
    const free = { ...priced, backgroundChangeCents: 0 };
    const quote = quoteCommission(free, { figures: 2, background: true, rush: false });
    expect(quote.lines.map((l) => l.label)).toEqual(["16 × 20 in painting", "1 extra figure", "Background change"]);
    expect(quote.lines[2]!.cents).toBe(0);
  });
});
