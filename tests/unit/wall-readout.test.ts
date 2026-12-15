import { describe, expect, it } from "vitest";
import type { PriceRow } from "@/modules/commission/commission-types";
import { readoutFor } from "@/modules/commission/wall-readout";

const rows: PriceRow[] = [
  {
    sizeKey: "12x16",
    label: "12 × 16 in",
    basePriceCents: 10000,
    extraFigureCents: 0,
    backgroundChangeCents: 0,
    rushCents: 0,
    widthCm: 30,
    heightCm: 41,
    isActive: true,
  },
  {
    sizeKey: "30x40",
    label: "30 × 40 in",
    basePriceCents: 25000,
    extraFigureCents: 0,
    backgroundChangeCents: 0,
    rushCents: 0,
    widthCm: 76,
    heightCm: 102,
    isActive: true,
  },
];

describe("wall readout", () => {
  it("shows the size, cm and price", () => {
    expect(readoutFor({ w: 10, h: 12 }, rows)).toEqual({
      size: "10 × 12 in",
      detail: "25 × 30 cm · priced as 12 × 16 in",
      price: "$110",
      error: null,
    });
  });

  it("asks for a size when there is none", () => {
    expect(readoutFor(null, rows).error).toBeNull();
    expect(readoutFor(null, rows).price).toBe("—");
  });

  it("flags sizes under the minimum and over 120 in", () => {
    expect(readoutFor({ w: 7, h: 9 }, rows).error).toBe("The smallest size is 8 × 10 in.");
    expect(readoutFor({ w: 150, h: 60 }, rows).error).toBe("Up to 120 in a side. Write to Hadi for larger.");
  });

  it("says Hadi prices very large sizes", () => {
    expect(readoutFor({ w: 40, h: 60 }, rows)).toMatchObject({ price: "Quote", error: null });
  });
});
