import { describe, expect, it } from "vitest";
import { arrived, createControls, movementInput, stepAngle } from "@/components/gallery3d/controls";

describe("movementInput", () => {
  it("reads WASD and arrow keys", () => {
    const c = createControls();
    c.keys.add("KeyW");
    expect(movementInput(c)).toEqual({ forward: 1, strafe: 0 });
    c.keys.clear();
    c.keys.add("ArrowLeft");
    expect(movementInput(c)).toEqual({ forward: 0, strafe: -1 });
  });

  it("reads the touch stick, pushing up to walk forward", () => {
    const c = createControls();
    c.stickY = -0.5;
    c.stickX = 0.25;
    expect(movementInput(c)).toEqual({ forward: 0.5, strafe: 0.25 });
  });

  it("does not walk faster on a diagonal", () => {
    const c = createControls();
    c.keys.add("KeyW").add("KeyD");
    const m = movementInput(c);
    expect(Math.hypot(m.forward, m.strafe)).toBeCloseTo(1);
  });
});

describe("stepAngle", () => {
  it("turns the short way round", () => {
    expect(stepAngle(3, -3, 1)).toBeCloseTo(3 + (2 * Math.PI - 6));
    expect(stepAngle(0, 1, 0.5)).toBeCloseTo(0.5);
  });
});

describe("arrived", () => {
  it("waits until the camera has both reached the spot and finished turning", () => {
    const target = { x: 1, z: 2, yaw: Math.PI };
    expect(arrived({ x: 1, z: 2 }, 0, target)).toBe(false);
    expect(arrived({ x: 1.5, z: 2 }, Math.PI, target)).toBe(false);
    expect(arrived({ x: 1, z: 2.001 }, -Math.PI + 0.001, target)).toBe(true);
  });
});
