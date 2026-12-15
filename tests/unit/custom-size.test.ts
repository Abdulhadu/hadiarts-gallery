import { describe, expect, it } from "vitest";
import type { PriceRow } from "@/modules/commission/commission-types";
import {
  customLabel,
  customOption,
  inchesFrom,
  matchCustomSize,
  selectedSize,
  sizeText,
} from "@/modules/commission/custom-size";

function row(sizeKey: string, w: number, h: number, base: number | null, isActive = true): PriceRow {
  return {
    sizeKey,
    label: `${w} × ${h} in`,
    basePriceCents: base,
    extraFigureCents: w * 100,
    backgroundChangeCents: 2000,
    rushCents: 3000,
    widthCm: Math.round(w * 2.54),
    heightCm: Math.round(h * 2.54),
    isActive,
  };
}

const ROWS = [
  row("30x40", 30, 40, 25000),
  row("12x16", 12, 16, 10000),
  row("16x20", 16, 20, 12000),
  row("18x24", 18, 24, 15000),
  row("24x36", 24, 36, 18000),
];

const price = (w: number, h: number, rows = ROWS) => customOption(w, h, rows)?.basePriceCents;

describe("custom size pricing", () => {
  it("adds 10 dollars to the smallest size for a custom size that fits it", () => {
    expect(price(10, 12)).toBe(11000);
  });

  it("charges the standard price when the custom size equals a standard size", () => {
    expect(price(12, 16)).toBe(10000);
    expect(price(16, 12)).toBe(10000);
  });

  it("uses the next larger size", () => {
    expect(price(14, 18)).toBe(12000);
    expect(price(16, 20)).toBe(12000);
    expect(price(17, 21)).toBe(15000);
  });

  it("treats landscape and portrait alike", () => {
    expect(price(30, 24)).toBe(18000);
    expect(price(24, 30)).toBe(18000);
  });

  it("needs both sides to fit", () => {
    expect(price(10, 30)).toBe(18000);
  });

  it("prices sizes up to 36 by 48 as 30 by 40", () => {
    expect(price(34, 46)).toBe(25000);
    expect(price(36, 48)).toBe(25000);
    const match = matchCustomSize(34, 46, ROWS);
    expect(match.kind === "priced" && match.label).toBe("30 × 40 in");
  });

  it("asks for a quote above 36 by 48", () => {
    expect(matchCustomSize(37, 48, ROWS).kind).toBe("quote");
    const option = customOption(40, 60, ROWS);
    expect(option?.basePriceCents).toBeNull();
    expect(option?.rushCents).toBe(3000);
  });

  it("rejects sizes under 8 by 10", () => {
    expect(matchCustomSize(7, 20, ROWS).kind).toBe("too-small");
    expect(matchCustomSize(8, 9, ROWS).kind).toBe("too-small");
    expect(customOption(7, 20, ROWS)).toBeNull();
  });

  it("skips sizes the admin turned off", () => {
    const rows = ROWS.map((r) => (r.sizeKey === "16x20" ? { ...r, isActive: false } : r));
    expect(price(14, 18, rows)).toBe(15000);
  });

  it("keeps the matched size's extras", () => {
    const option = customOption(14, 18, ROWS)!;
    expect(option.extraFigureCents).toBe(1600);
    expect(option.label).toBe("14 × 18 in (custom)");
  });

  it("follows an admin price set to ask", () => {
    const rows = ROWS.map((r) => (r.sizeKey === "18x24" ? { ...r, basePriceCents: null } : r));
    expect(price(17, 22, rows)).toBeNull();
  });
});

describe("custom size review fixes", () => {
  it("quotes sizes past the largest offered size when 30 by 40 is switched off", () => {
    const rows = ROWS.map((r) => (r.sizeKey === "30x40" ? { ...r, isActive: false } : r));
    expect(matchCustomSize(28, 38, rows).kind).toBe("quote");
    expect(matchCustomSize(34, 46, rows).kind).toBe("quote");
  });

  it("keeps the cm shown on a size card in that size", () => {
    expect(price(inchesFrom(41, "cm"), inchesFrom(51, "cm"))).toBe(12000);
    expect(price(inchesFrom(30, "cm"), inchesFrom(41, "cm"))).toBe(10000);
    expect(price(inchesFrom(46, "cm"), inchesFrom(61, "cm"))).toBe(15000);
  });

  it("adds the 10 dollars only to sizes within 12 by 16", () => {
    const rows = ROWS.map((r) => (r.sizeKey === "12x16" ? { ...r, isActive: false } : r));
    expect(price(10, 12, rows)).toBe(12000);
  });
});

describe("custom size helpers", () => {
  it("converts cm to inches with one decimal", () => {
    expect(inchesFrom(61, "cm")).toBe(24);
    expect(inchesFrom(76, "cm")).toBe(29.9);
    expect(inchesFrom(24.26, "in")).toBe(24.3);
  });

  it("labels custom sizes", () => {
    expect(customLabel(24, 29.9)).toBe("24 × 29.9 in (custom)");
  });

  it("describes the size of an order", () => {
    expect(sizeText({ sizeKey: "16x20" })).toBe("16 × 20 in");
    expect(sizeText({ sizeKey: "custom", customWidthIn: 24, customHeightIn: 30 })).toBe("24 × 30 in (custom)");
    expect(sizeText({ sizeKey: "custom" })).toBe("Custom size");
    expect(sizeText({})).toBeNull();
  });
});

describe("selected size", () => {
  it("returns the standard row or the custom option with its size in cm", () => {
    expect(selectedSize({ sizeKey: "16x20" }, ROWS)).toMatchObject({
      option: { basePriceCents: 12000 },
      widthCm: 41,
      heightCm: 51,
    });
    expect(selectedSize({ sizeKey: "custom", customWidthIn: 24, customHeightIn: 30 }, ROWS)).toMatchObject({
      option: { label: "24 × 30 in (custom)", basePriceCents: 18000 },
      widthCm: 61,
      heightCm: 76,
    });
    expect(selectedSize({ sizeKey: "custom", customWidthIn: 24 }, ROWS)).toBeNull();
    expect(selectedSize({}, ROWS)).toBeNull();
  });
});

describe("size presets", () => {
  it("lists paper sizes that all meet the minimum and the active canvas sizes", async () => {
    const { PAPER_SIZES, canvasSizes } = await import("@/modules/commission/size-presets");
    for (const p of PAPER_SIZES) expect(matchCustomSize(p.w, p.h, ROWS).kind).not.toBe("too-small");
    const rows = ROWS.map((r) => (r.sizeKey === "16x20" ? { ...r, isActive: false } : r));
    expect(canvasSizes(rows).map((p) => p.label)).toEqual(["12×16", "18×24", "24×36", "30×40"]);
  });
});
