import { describe, expect, it } from "vitest";
import { moveWithCollisions, viewpointFor, PLAYER_RADIUS } from "@/modules/gallery3d/collision";
import type { Wall } from "@/modules/gallery3d/layout";

const wallAtX5: Wall = { x1: 5, z1: -4, x2: 5, z2: 4 };
const withDoor: Wall[] = [
  { x1: 5, z1: -4, x2: 5, z2: -1 },
  { x1: 5, z1: 1, x2: 5, z2: 4 },
];

describe("moveWithCollisions", () => {
  it("moves freely in open space", () => {
    const end = moveWithCollisions({ x: 0, z: 0 }, { x: 1, z: 0.5 }, [wallAtX5]);
    expect(end.x).toBeCloseTo(1);
    expect(end.z).toBeCloseTo(0.5);
  });

  it("stops at a wall instead of passing through it", () => {
    const end = moveWithCollisions({ x: 4, z: 0 }, { x: 3, z: 0 }, [wallAtX5]);
    expect(end.x).toBeLessThanOrEqual(5 - PLAYER_RADIUS + 1e-6);
  });

  it("does not tunnel through a wall on a very long step", () => {
    const end = moveWithCollisions({ x: 4, z: 0 }, { x: 40, z: 0 }, [wallAtX5]);
    expect(end.x).toBeLessThan(5);
  });

  it("slides along a wall when walking into it at an angle", () => {
    const end = moveWithCollisions({ x: 4.5, z: 0 }, { x: 1, z: 1 }, [wallAtX5]);
    expect(end.x).toBeLessThan(5);
    expect(end.z).toBeGreaterThan(0.9);
  });

  it("walks through a doorway", () => {
    const end = moveWithCollisions({ x: 4, z: 0 }, { x: 2, z: 0 }, withDoor);
    expect(end.x).toBeCloseTo(6);
  });
});

describe("viewpointFor", () => {
  it("stands in front of a north-wall painting and looks at it", () => {
    const v = viewpointFor({ x: 3, z: -3.97, rotationY: 0, widthM: 1, heightM: 1 });
    expect(v.x).toBeCloseTo(3);
    expect(v.z).toBeGreaterThan(-3.97 + 1);
    expect(v.yaw).toBeCloseTo(0);
  });

  it("faces a south-wall painting the other way and steps back further for big ones", () => {
    const small = viewpointFor({ x: 3, z: 3.97, rotationY: Math.PI, widthM: 0.5, heightM: 0.5 });
    const big = viewpointFor({ x: 3, z: 3.97, rotationY: Math.PI, widthM: 3, heightM: 2 });
    expect(Math.abs(small.yaw)).toBeCloseTo(Math.PI);
    expect(big.z).toBeLessThan(small.z);
    expect(big.z).toBeGreaterThan(-3.97);
  });
});
