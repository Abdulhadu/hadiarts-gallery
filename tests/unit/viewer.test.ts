import { describe, expect, it } from "vitest";
import { clampPan, clampZoom, nextZoom, step } from "@/modules/catalog/viewer";

describe("viewer helpers", () => {
  it("keeps zoom between 1x and 4x", () => {
    expect(clampZoom(0.2)).toBe(1);
    expect(clampZoom(2.5)).toBe(2.5);
    expect(clampZoom(9)).toBe(4);
    expect(clampZoom(Number.NaN)).toBe(1);
  });

  it("steps zoom in and out by half and toggles 1x and 2x", () => {
    expect(nextZoom(1, "in")).toBe(1.5);
    expect(nextZoom(4, "in")).toBe(4);
    expect(nextZoom(1, "out")).toBe(1);
    expect(nextZoom(1, "toggle")).toBe(2);
    expect(nextZoom(3, "toggle")).toBe(1);
  });

  it("moves between photos and wraps around", () => {
    expect(step(0, 1, 3)).toBe(1);
    expect(step(2, 1, 3)).toBe(0);
    expect(step(0, -1, 3)).toBe(2);
    expect(step(0, 1, 1)).toBe(0);
    expect(step(0, 1, 0)).toBe(0);
  });

  it("never pans past the image edge and centres at 1x", () => {
    const box = { width: 400, height: 300 };
    expect(clampPan({ x: 50, y: 50 }, 1, box)).toEqual({ x: 0, y: 0 });
    expect(clampPan({ x: 500, y: -500 }, 2, box)).toEqual({ x: 200, y: -150 });
    expect(clampPan({ x: 10, y: 20 }, 2, box)).toEqual({ x: 10, y: 20 });
  });
});
