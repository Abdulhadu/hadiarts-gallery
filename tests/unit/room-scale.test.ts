import { describe, expect, it } from "vitest";
import { roomScale, WALL } from "@/modules/catalog/room-scale";

describe("roomScale", () => {
  it("places a painting at true size against a 300 x 250 cm wall", () => {
    expect(roomScale({ widthCm: 60, heightCm: 75 })).toEqual({ widthPct: 20, heightPct: 30, capped: false });
  });

  it("returns null without a usable size", () => {
    expect(roomScale({})).toBeNull();
    expect(roomScale({ widthCm: "60", heightCm: 75 })).toBeNull();
    expect(roomScale({ widthCm: 0, heightCm: 75 })).toBeNull();
    expect(roomScale({ widthCm: -5, heightCm: 75 })).toBeNull();
    expect(roomScale({ widthCm: Number.NaN, heightCm: 75 })).toBeNull();
  });

  it("caps a very large painting so it never leaves the wall and keeps its shape", () => {
    const big = roomScale({ widthCm: 400, heightCm: 200 })!;
    expect(big.capped).toBe(true);
    expect(big.widthPct).toBeLessThanOrEqual(90);
    expect(big.heightPct).toBeLessThanOrEqual(60);
    const ratio = (big.widthPct * WALL.widthCm) / (big.heightPct * WALL.heightCm);
    expect(ratio).toBeCloseTo(2, 5);
  });

  it("keeps a very small painting visible", () => {
    const small = roomScale({ widthCm: 10, heightCm: 10 })!;
    expect(small.widthPct).toBeGreaterThan(3);
    expect(small.capped).toBe(false);
  });
});
