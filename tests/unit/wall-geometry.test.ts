import { describe, expect, it } from "vitest";
import {
  WALL_WIDTH_IN,
  defaultPlacement,
  moveRect,
  rectFromPoints,
  snap,
  viewFor,
  wallInches,
} from "@/modules/commission/wall-geometry";

describe("wall geometry", () => {
  it("snaps to half inches", () => {
    expect(snap(24.26)).toBe(24.5);
    expect(snap(24.2)).toBe(24);
  });

  it("turns feet into inches of wall", () => {
    expect(wallInches(9)).toBe(108);
    expect(wallInches(20)).toBe(168);
    expect(wallInches(3)).toBe(84);
  });

  it("hangs a canvas centred, its bottom 46 in above the floor", () => {
    expect(defaultPlacement(24, 30, 108)).toEqual({ x: 84, y: 32, w: 24, h: 30 });
  });

  it("keeps a tall canvas below the ceiling and a wide one on the wall", () => {
    expect(defaultPlacement(30, 90, 108).y).toBe(3);
    const wide = defaultPlacement(300, 20, 108);
    expect(wide.x).toBe(0);
    expect(wide.w).toBe(WALL_WIDTH_IN);
  });

  it("draws from any corner and stays on the wall", () => {
    expect(rectFromPoints({ x: 50, y: 60 }, { x: 20.2, y: 30.1 }, 108)).toEqual({ x: 20, y: 30, w: 30, h: 30 });
    const clipped = rectFromPoints({ x: -10, y: 0 }, { x: 30, y: 200 }, 108);
    expect(clipped).toEqual({ x: 0, y: 3, w: 30, h: 100 });
  });

  it("moves a canvas without leaving the wall", () => {
    const rect = { x: 84, y: 32, w: 24, h: 30 };
    expect(moveRect(rect, { x: 100, y: 50 }, { x: 12, y: 15 }, 108)).toEqual({ x: 88, y: 35, w: 24, h: 30 });
    expect(moveRect(rect, { x: 500, y: 500 }, { x: 0, y: 0 }, 108)).toEqual({ x: 168, y: 73, w: 24, h: 30 });
  });

  it("fits floor to ceiling in the free area and centres the room there", () => {
    const view = viewFor({ w: 1000, h: 600 }, 108, 24, { top: 0, right: 0, bottom: 0 });
    expect(view.k).toBeCloseTo(134 / 600);
    expect(view.x + 500 * view.k).toBeCloseTo(96);
    expect(view.y + 600 * view.k).toBeCloseTo(128);
  });

  it("keeps the room clear of a side panel and a bottom sheet", () => {
    const side = viewFor({ w: 1000, h: 600 }, 108, 24, { top: 0, right: 300, bottom: 0 });
    expect(side.x + 350 * side.k).toBeCloseTo(96);
    const sheet = viewFor({ w: 330, h: 640 }, 108, 24, { top: 100, right: 0, bottom: 260 });
    expect(sheet.y + 100 * sheet.k).toBeCloseTo(-6);
  });

  it("zooms out so a wide canvas fits", () => {
    const view = viewFor({ w: 330, h: 640 }, 108, 150, { top: 0, right: 0, bottom: 0 });
    expect(330 * view.k).toBeGreaterThanOrEqual(190);
  });
});
