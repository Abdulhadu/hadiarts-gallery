import type { Viewpoint } from "./collision";

const DOOR_CLEARANCE = 0.8;

export function planRoute(from: { x: number; z: number }, to: Viewpoint, doors: number[]): Viewpoint[] {
  const forward = to.x >= from.x;
  const crossed = doors
    .filter((d) => (forward ? d > from.x && d < to.x : d < from.x && d > to.x))
    .sort((a, b) => (forward ? a - b : b - a));
  const yaw = forward ? -Math.PI / 2 : Math.PI / 2;
  const step = forward ? DOOR_CLEARANCE : -DOOR_CLEARANCE;
  return [
    ...crossed.flatMap((d) => [
      { x: d - step, z: 0, yaw },
      { x: d + step, z: 0, yaw },
    ]),
    to,
  ];
}

const WALK = 4;
const EASE = 3;

export type RouteState = { x: number; z: number; yaw: number; route: Viewpoint[] };

function turn(from: number, to: number, t: number): number {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;
}

export function followRoute(s: RouteState, dt: number): RouteState {
  const [next, ...rest] = s.route;
  if (!next) return s;
  const dx = next.x - s.x;
  const dz = next.z - s.z;
  const distance = Math.hypot(dx, dz);
  if (rest.length > 0) {
    const step = Math.min(distance, WALK * dt);
    const ratio = distance === 0 ? 0 : step / distance;
    const moved = { x: s.x + dx * ratio, z: s.z + dz * ratio, yaw: turn(s.yaw, next.yaw, Math.min(1, dt * 6)) };
    return { ...moved, route: distance - step < 0.05 ? rest : s.route };
  }
  const t = Math.min(1, dt * EASE);
  const x = s.x + dx * t;
  const z = s.z + dz * t;
  const yaw = turn(s.yaw, next.yaw, t);
  const left = Math.abs(Math.atan2(Math.sin(next.yaw - yaw), Math.cos(next.yaw - yaw)));
  const done = Math.hypot(next.x - x, next.z - z) < 0.02 && left < 0.01;
  return { x, z, yaw, route: done ? [] : s.route };
}
