import { describe, expect, it } from "vitest";
import { estimateShipping, type RateTable } from "@/modules/shipping/estimate";

const table: RateTable = [
  {
    id: "z1",
    name: "North America",
    countries: ["US", "CA"],
    rates: [
      { id: "r1", packageType: "tube", maxSizeCm: 80, minCents: 4500, maxCents: 6000 },
      { id: "r2", packageType: "tube", maxSizeCm: 120, minCents: 6500, maxCents: 8000 },
      { id: "r3", packageType: "crate", maxSizeCm: 80, minCents: 12000, maxCents: 15000 },
    ],
  },
  { id: "z2", name: "Gulf", countries: ["AE"], rates: [] },
];

describe("estimateShipping", () => {
  it("gives the smallest fitting rate for each package type, by the painting's longest side", () => {
    expect(estimateShipping(table, "US", { widthCm: 41, heightCm: 51 })).toEqual({
      kind: "estimate",
      zone: "North America",
      options: [
        { packageType: "tube", minCents: 4500, maxCents: 6000 },
        { packageType: "crate", minCents: 12000, maxCents: 15000 },
      ],
    });
  });

  it("uses a bigger tube when the painting is larger, and drops package types that are too small", () => {
    expect(estimateShipping(table, "CA", { widthCm: 76, heightCm: 102 })).toEqual({
      kind: "estimate",
      zone: "North America",
      options: [{ packageType: "tube", minCents: 6500, maxCents: 8000 }],
    });
  });

  it("says Hadi will quote for a country without a zone, a zone without rates, or a size above every rate", () => {
    expect(estimateShipping(table, "PK", { widthCm: 41, heightCm: 51 })).toEqual({ kind: "quote", reason: "no-zone" });
    expect(estimateShipping(table, "AE", { widthCm: 41, heightCm: 51 })).toEqual({ kind: "quote", reason: "no-rate" });
    expect(estimateShipping(table, "US", { widthCm: 150, heightCm: 90 })).toEqual({
      kind: "quote",
      reason: "too-large",
    });
  });

  it("matches the exact maximum size and ignores country letter case", () => {
    const result = estimateShipping(table, "us", { widthCm: 80, heightCm: 60 });
    expect(result.kind === "estimate" && result.options[0]).toEqual({
      packageType: "tube",
      minCents: 4500,
      maxCents: 6000,
    });
  });
});
