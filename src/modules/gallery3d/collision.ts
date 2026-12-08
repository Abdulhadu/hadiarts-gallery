import type { Wall } from "./layout";

export const PLAYER_RADIUS = 0.35;

type Point = { x: number; z: number };

function pushOut(p: Point, wall: Wall, radius: number): Point {
  const dx = wall.x2 - wall.x1;
  const dz = wall.z2 - wall.z1;
  const lengthSq = dx * dx + dz * dz;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - wall.x1) * dx + (p.z - wall.z1) * dz) / lengthSq));
  const cx = wall.x1 + t * dx;
  const cz = wall.z1 + t * dz;
  const ox = p.x - cx;
  const oz = p.z - cz;
  const distance = Math.hypot(ox, oz);
  if (distance >= radius || distance === 0) return p;
  const push = (radius - distance) / distance;
  return { x: p.x + ox * push, z: p.z + oz * push };
}

export function moveWithCollisions(start: Point, delta: Point, walls: Wall[], radius = PLAYER_RADIUS): Point {
  const steps = Math.max(1, Math.ceil(Math.hypot(delta.x, delta.z) / (radius / 2)));
  let p = { ...start };
  for (let i = 0; i < steps; i++) {
    p = { x: p.x + delta.x / steps, z: p.z + delta.z / steps };
    for (const wall of walls) p = pushOut(p, wall, radius);
  }
  return p;
}

export type Viewpoint = { x: number; z: number; yaw: number };

export function viewpointFor(p: {
  x: number;
  z: number;
  rotationY: number;
  widthM: number;
  heightM: number;
}): Viewpoint {
  const distance = Math.max(2, p.heightM * 1.3 + 0.8, p.widthM * 0.9);
  const facing = Math.cos(p.rotationY) > 0 ? 1 : -1;
  return { x: p.x, z: p.z + facing * distance, yaw: facing > 0 ? 0 : Math.PI };
}
