import { describe, expect, it } from "vitest";
import { controlsActive, createControls, movementInput } from "@/components/gallery3d/controls";
import { followRoute, planRoute } from "@/modules/gallery3d/route";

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

describe("planRoute", () => {
  it("goes straight when the target is in the same room", () => {
    const to = { x: 3, z: 1.9, yaw: Math.PI };
    expect(planRoute({ x: 2, z: -1 }, to, [10, 20])).toEqual([to]);
  });

  it("walks through each doorway on the way, facing the way it walks", () => {
    const to = { x: 25, z: -1.9, yaw: 0 };
    const route = planRoute({ x: 2, z: 1.5 }, to, [10, 20]);
    expect(route.map((p) => Math.round(p.x * 10) / 10)).toEqual([9.2, 10.8, 19.2, 20.8, 25]);
    for (const p of route.slice(0, -1)) {
      expect(p.z).toBe(0);
      expect(-Math.sin(p.yaw)).toBeCloseTo(1);
    }
    expect(route.at(-1)).toEqual(to);
  });

  it("works walking back towards the entrance too", () => {
    const route = planRoute({ x: 25, z: 0 }, { x: 2, z: 0, yaw: 0 }, [10, 20]);
    expect(route.map((p) => Math.round(p.x * 10) / 10)).toEqual([20.8, 19.2, 10.8, 9.2, 2]);
    expect(-Math.sin(route[0]!.yaw)).toBeCloseTo(-1);
  });
});

describe("followRoute", () => {
  it("walks through a waypoint at a steady pace and moves on to the next stop", () => {
    const route = [
      { x: 1, z: 0, yaw: -Math.PI / 2 },
      { x: 5, z: 0, yaw: 0 },
    ];
    let s = { x: 0, z: 0, yaw: -Math.PI / 2, route };
    s = followRoute(s, 0.1);
    expect(s.x).toBeCloseTo(0.4);
    expect(s.route).toHaveLength(2);
    for (let i = 0; i < 5; i++) s = followRoute(s, 0.1);
    expect(s.route).toHaveLength(1);
  });

  it("eases into the final stop and finishes facing it", () => {
    let s = { x: 0, z: 0, yaw: 0, route: [{ x: 1, z: 1, yaw: Math.PI }] };
    for (let i = 0; i < 200 && s.route.length; i++) s = followRoute(s, 0.05);
    expect(s.route).toHaveLength(0);
    expect(s.x).toBeCloseTo(1, 1);
    expect(Math.abs(Math.cos(s.yaw) + 1)).toBeLessThan(0.01);
  });
});

describe("controlsActive", () => {
  it("is idle when nothing is pressed, dragged or walking", () => {
    expect(controlsActive(createControls())).toBe(false);
  });

  it("wakes for keys, the stick, looking around and a walking route", () => {
    const keys = createControls();
    keys.keys.add("KeyW");
    const stick = createControls();
    stick.stickX = 0.3;
    const look = createControls();
    look.lookY = 0.01;
    const route = createControls();
    route.route = [{ x: 1, z: 0, yaw: 0 }];
    for (const c of [keys, stick, look, route]) expect(controlsActive(c)).toBe(true);
  });

  it("ignores keys that do not move the visitor", () => {
    const c = createControls();
    c.keys.add("KeyQ");
    expect(controlsActive(c)).toBe(false);
  });
});
