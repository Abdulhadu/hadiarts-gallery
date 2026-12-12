import { describe, expect, it } from "vitest";
import { FRAME_FINISH, nearestSpots, pictureLight, SPOT_COUNT } from "@/modules/gallery3d/lighting";
import { nextDpr, sampleFps, textureAction } from "@/modules/gallery3d/streaming";

function at(id: string, x: number, wall: "north" | "south" = "north") {
  return {
    id,
    x,
    y: 1.55,
    z: wall === "north" ? -3.88 : 3.88,
    rotationY: wall === "north" ? 0 : Math.PI,
    widthM: 1,
    heightM: 0.8,
  };
}

describe("nearestSpots", () => {
  it("lights the paintings closest to the visitor, always the same number", () => {
    const paintings = Array.from({ length: 20 }, (_, i) => at(`p${i}`, i * 2));
    const spots = nearestSpots(paintings, 10.4);
    expect(spots).toHaveLength(SPOT_COUNT);
    expect(spots.map((p) => p.id)).toContain("p5");
    expect(spots.map((p) => p.id)).not.toContain("p19");
  });

  it("returns fewer when there are fewer paintings", () => {
    expect(nearestSpots([at("a", 0)], 0)).toHaveLength(1);
  });

  it("breaks ties the same way every time", () => {
    const paintings = [at("b", 1), at("a", -1), at("c", 5)];
    expect(nearestSpots(paintings, 0).map((p) => p.id)).toEqual(
      nearestSpots([...paintings].reverse(), 0).map((p) => p.id),
    );
  });
});

describe("pictureLight", () => {
  it("mounts the lamp above the frame, out from the wall, aimed at the painting's centre", () => {
    const p = at("a", 3);
    const light = pictureLight(p);
    expect(light.lamp.y).toBeGreaterThan(p.y + p.heightM / 2);
    expect(light.lamp.z).toBeGreaterThan(p.z);
    expect(light.lamp.x).toBe(3);
    expect(light.target).toEqual({ x: 3, y: p.y, z: p.z });
  });

  it("points out of a south wall the other way", () => {
    const p = at("b", 3, "south");
    expect(pictureLight(p).lamp.z).toBeLessThan(p.z);
  });

  it("widens the beam for wider paintings", () => {
    const small = pictureLight({ ...at("s", 0), widthM: 0.4 });
    const big = pictureLight({ ...at("b", 0), widthM: 2.4 });
    expect(big.angle).toBeGreaterThan(small.angle);
    expect(big.angle).toBeLessThanOrEqual(Math.PI / 3);
  });
});

describe("FRAME_FINISH", () => {
  it("has a metallic gold, a glossy black and a satin walnut", () => {
    expect(FRAME_FINISH.gold.metalness).toBeGreaterThan(0.7);
    expect(FRAME_FINISH.black.roughness).toBeLessThan(0.4);
    expect(FRAME_FINISH.walnut.metalness).toBe(0);
  });
});

describe("textureAction", () => {
  it("loads sharp up close, normal near, keeps in between, drops far away", () => {
    expect(textureAction(2)).toBe("sharp");
    expect(textureAction(5)).toBe("load");
    expect(textureAction(20)).toBe("keep");
    expect(textureAction(40)).toBe("drop");
  });
});

describe("nextDpr", () => {
  it("lowers sharpness when the frame rate is low and raises it back when smooth", () => {
    expect(nextDpr(1.5, 25)).toBe(1);
    expect(nextDpr(1, 25)).toBe(0.75);
    expect(nextDpr(0.75, 20)).toBe(0.75);
    expect(nextDpr(1, 58)).toBe(1.25);
    expect(nextDpr(1.5, 60, 1.5)).toBe(1.5);
    expect(nextDpr(1, 45)).toBe(1);
  });
});

describe("sampleFps", () => {
  it("reports the frame rate after two seconds of steady frames", () => {
    let w = { count: 0, time: 0 };
    let fps: number | null = null;
    for (let i = 0; i < 121; i++) ({ window: w, fps } = sampleFps(w, 1 / 60));
    expect(fps).toBeCloseTo(60, 0);
    expect(w).toEqual({ count: 0, time: 0 });
  });

  it("skips the pause while the scene sat still, so a quiet gallery is not mistaken for a slow phone", () => {
    const after = sampleFps({ count: 10, time: 0.2 }, 30);
    expect(after).toEqual({ window: { count: 10, time: 0.2 }, fps: null });
  });
});
