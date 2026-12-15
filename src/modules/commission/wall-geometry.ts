export const WALL_WIDTH_IN = 192;
export const FLOOR_DEPTH_IN = 20;
export const CEILING_GAP_IN = 3;
export const SKIRTING_IN = 5;
export const HANG_ABOVE_FLOOR_IN = 46;
export const SOFA = { width: 84, height: 33 } as const;
export const WALL_FEET = { min: 7, max: 14, initial: 9 } as const;

export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function snap(value: number, step = 0.5): number {
  return Math.round(value / step) * step;
}

export function wallInches(feet: number): number {
  return clamp(feet, WALL_FEET.min, WALL_FEET.max) * 12;
}

function bottomLimit(wallIn: number) {
  return wallIn - SKIRTING_IN;
}

export function defaultPlacement(w: number, h: number, wallIn: number): Rect {
  const width = Math.min(w, WALL_WIDTH_IN);
  const height = Math.min(h, bottomLimit(wallIn) - CEILING_GAP_IN);
  const x = clamp((WALL_WIDTH_IN - width) / 2, 0, WALL_WIDTH_IN - width);
  const y = clamp(wallIn - HANG_ABOVE_FLOOR_IN - height, CEILING_GAP_IN, bottomLimit(wallIn) - height);
  return { x, y, w: width, h: height };
}

function onWall(p: Point, wallIn: number): Point {
  return { x: snap(clamp(p.x, 0, WALL_WIDTH_IN)), y: snap(clamp(p.y, CEILING_GAP_IN, bottomLimit(wallIn))) };
}

export function rectFromPoints(a: Point, b: Point, wallIn: number): Rect {
  const p = onWall(a, wallIn);
  const q = onWall(b, wallIn);
  return { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(p.x - q.x), h: Math.abs(p.y - q.y) };
}

export function moveRect(rect: Rect, pointer: Point, grab: Point, wallIn: number): Rect {
  return {
    ...rect,
    x: snap(clamp(pointer.x - grab.x, 0, WALL_WIDTH_IN - rect.w)),
    y: snap(clamp(pointer.y - grab.y, CEILING_GAP_IN, bottomLimit(wallIn) - rect.h)),
  };
}
