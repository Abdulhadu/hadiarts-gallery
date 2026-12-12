import { describe, expect, it } from "vitest";
import { FRAME_DEPTH, FRAME_WIDTH, paintingParts } from "@/modules/gallery3d/instances";

function hung(id: string, frame: "gold" | "black" | "walnut", wall: "north" | "south" = "north") {
  return {
    id,
    x: 2,
    y: 1.55,
    z: wall === "north" ? -3.88 : 3.88,
    rotationY: wall === "north" ? 0 : Math.PI,
    widthM: 1,
    heightM: 0.8,
    frame,
  };
}

describe("paintingParts", () => {
  it("groups frames by finish so each finish is one draw call", () => {
    const parts = paintingParts([hung("a", "gold"), hung("b", "gold"), hung("c", "black")]);
    expect(parts.frames.gold).toHaveLength(2);
    expect(parts.frames.black).toHaveLength(1);
    expect(parts.frames.walnut).toHaveLength(0);
    expect(parts.lips).toHaveLength(3);
    expect(parts.lamps).toHaveLength(3);
    expect(parts.washes).toHaveLength(3);
  });

  it("sizes the frame around the painting and sits it out from the wall", () => {
    const [frame] = paintingParts([hung("a", "walnut")]).frames.walnut;
    expect(frame!.scale).toEqual([1 + FRAME_WIDTH * 2, 0.8 + FRAME_WIDTH * 2, FRAME_DEPTH]);
    expect(frame!.position[2]).toBeCloseTo(-3.88 + FRAME_DEPTH / 2);
  });

  it("mirrors parts on the south wall to face into the room", () => {
    const [frame] = paintingParts([hung("a", "walnut", "south")]).frames.walnut;
    expect(frame!.position[2]).toBeCloseTo(3.88 - FRAME_DEPTH / 2);
    expect(frame!.rotationY).toBeCloseTo(Math.PI);
  });

  it("hangs the lamp above the frame", () => {
    const [lamp] = paintingParts([hung("a", "gold")]).lamps;
    expect(lamp!.position[1]).toBeGreaterThan(1.55 + 0.4 + FRAME_WIDTH);
  });
});
