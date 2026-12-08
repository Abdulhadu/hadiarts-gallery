import type { Viewpoint } from "@/modules/gallery3d/collision";

export type ControlState = {
  keys: Set<string>;
  stickX: number;
  stickY: number;
  lookX: number;
  lookY: number;
  target: Viewpoint | null;
};

export function createControls(): ControlState {
  return { keys: new Set(), stickX: 0, stickY: 0, lookX: 0, lookY: 0, target: null };
}

const FORWARD = ["KeyW", "ArrowUp"];
const BACK = ["KeyS", "ArrowDown"];
const LEFT = ["KeyA", "ArrowLeft"];
const RIGHT = ["KeyD", "ArrowRight"];

export const MOVE_KEYS = new Set([...FORWARD, ...BACK, ...LEFT, ...RIGHT]);

function pressed(keys: Set<string>, codes: string[]): number {
  return codes.some((c) => keys.has(c)) ? 1 : 0;
}

export function movementInput(c: ControlState): { forward: number; strafe: number } {
  const forward = pressed(c.keys, FORWARD) - pressed(c.keys, BACK) - c.stickY;
  const strafe = pressed(c.keys, RIGHT) - pressed(c.keys, LEFT) + c.stickX;
  const length = Math.hypot(forward, strafe);
  return length > 1 ? { forward: forward / length, strafe: strafe / length } : { forward, strafe };
}

export function stepAngle(from: number, to: number, t: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + diff * t;
}

export function arrived(pos: { x: number; z: number }, yaw: number, target: Viewpoint): boolean {
  const turn = Math.abs(Math.atan2(Math.sin(target.yaw - yaw), Math.cos(target.yaw - yaw)));
  return Math.hypot(target.x - pos.x, target.z - pos.z) < 0.02 && turn < 0.01;
}
